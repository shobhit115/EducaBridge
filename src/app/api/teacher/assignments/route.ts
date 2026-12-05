import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireTeacher } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { AssignmentDocument } from "@/models/assignment";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { SubmissionDocument } from "@/models/submission";
import type { UserDocument } from "@/models/user";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const batches = await db
      .collection<BatchDocument>("batches")
      .find({ teacherId: teacher.userDoc._id })
      .toArray();

    if (batches.length === 0) {
      return NextResponse.json({ batches: [], assignments: [] });
    }

    const batchIds = batches.map((b) => b._id!);
    const courseIds = batches.map((b) => b.courseId).filter((id): id is ObjectId => Boolean(id));

    const [courses, assignments, submissions, enrollments] = await Promise.all([
      courseIds.length
        ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray()
        : [],
      db
        .collection<AssignmentDocument>("assignments")
        .find({ batchId: { $in: batchIds } })
        .sort({ createdAt: -1 })
        .toArray(),
      db.collection<SubmissionDocument>("submissions").find({ batchId: { $in: batchIds } }).toArray(),
      db
        .collection<EnrollmentDocument>("enrollments")
        .find({
          batchId: { $in: batchIds },
          $or: [{ enrollmentStatus: "active" }, { status: "active" }],
        })
        .toArray(),
    ]);

    const studentIds = Array.from(
      new Set(submissions.map((s) => s.studentId.toHexString()))
    ).map((id) => new ObjectId(id));
    const students = studentIds.length
      ? await db.collection<UserDocument>("users").find({ _id: { $in: studentIds } }).toArray()
      : [];

    const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
    const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));
    const studentMap = new Map(students.map((s) => [s._id!.toHexString(), s]));

    const enrolledCountByBatch = new Map<string, number>();
    for (const e of enrollments) {
      const k = e.batchId.toHexString();
      enrolledCountByBatch.set(k, (enrolledCountByBatch.get(k) || 0) + 1);
    }

    const subsByAssignment = new Map<string, SubmissionDocument[]>();
    for (const sub of submissions) {
      const k = sub.assignmentId.toHexString();
      const arr = subsByAssignment.get(k) || [];
      arr.push(sub);
      subsByAssignment.set(k, arr);
    }

    return NextResponse.json({
      batches: batches.map((b) => ({
        id: b._id!.toHexString(),
        name: b.batchName || b.batchCode || "Batch",
        courseTitle:
          (b.courseId && courseMap.get(b.courseId.toHexString())?.title) ||
          `${b.language} ${b.level}`,
      })),
      assignments: assignments.map((a) => {
        const b = batchMap.get(a.batchId.toHexString());
        const c = b?.courseId ? courseMap.get(b.courseId.toHexString()) : undefined;
        const totalStudents = enrolledCountByBatch.get(a.batchId.toHexString()) ?? 0;
        const subs = subsByAssignment.get(a._id!.toHexString()) || [];
        const reviewedCount = subs.filter(
          (s) => s.status === "graded" || s.status === "returned"
        ).length;

        return {
          id: a._id!.toHexString(),
          batchId: a.batchId.toHexString(),
          batchName: b?.batchName || b?.batchCode || "Batch",
          courseTitle: c?.title || `${b?.language || ""} ${b?.level || ""}`.trim(),
          title: a.title,
          description: a.description,
          dueAt: a.dueAt.toISOString(),
          maxScore: a.maxScore,
          attachmentUrl: a.attachmentUrl ?? null,
          totalStudents,
          submittedCount: subs.length,
          pendingCount: Math.max(0, totalStudents - subs.length),
          reviewedCount,
          submissions: subs.map((s) => {
            const st = studentMap.get(s.studentId.toHexString());
            return {
              id: s._id!.toHexString(),
              studentId: s.studentId.toHexString(),
              studentName: st?.fullName || "Student",
              studentEmail: st?.email || "",
              content: s.content || "",
              fileUrl: s.fileUrl || null,
              score: s.score ?? null,
              feedback: s.feedback || "",
              status: s.status,
              submittedAt: s.submittedAt.toISOString(),
            };
          }),
        };
      }),
    });
  } catch (err) {
    console.error("teacher/assignments GET error:", err);
    return NextResponse.json({ error: "Failed to load assignments." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const batchId = String(body.batchId || "").trim();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const dueAt = body.dueAt ? new Date(body.dueAt) : null;
    const maxScore = Number(body.maxScore || 100);
    const attachmentUrl = body.attachmentUrl ? String(body.attachmentUrl).trim() : null;

    if (!ObjectId.isValid(batchId) || title.length < 3 || description.length < 5 || !dueAt) {
      return NextResponse.json(
        { error: "Batch, title, description, and due date are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const batch = await db.collection<BatchDocument>("batches").findOne({
      _id: new ObjectId(batchId),
      teacherId: teacher.userDoc._id,
    });
    if (!batch) {
      return NextResponse.json({ error: "Forbidden: batch not assigned to you." }, { status: 403 });
    }

    const now = new Date();
    const res = await db.collection<AssignmentDocument>("assignments").insertOne({
      batchId: batch._id!,
      teacherId: teacher.userDoc._id,
      title,
      description,
      dueAt,
      maxScore: Number.isFinite(maxScore) && maxScore > 0 ? maxScore : 100,
      attachmentUrl,
      createdAt: now,
      updatedAt: now,
    });

    await recordAuditLog({
      actorId: teacher.userDoc._id,
      actorEmail: teacher.email,
      actorRole: "teacher",
      action: "teacher.create_assignment",
      targetCollection: "assignments",
      targetId: res.insertedId.toHexString(),
      metadata: { batchId, title },
    });

    return NextResponse.json({ success: true, id: res.insertedId.toHexString() }, { status: 201 });
  } catch (err) {
    console.error("teacher/assignments POST error:", err);
    return NextResponse.json({ error: "Failed to create assignment." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const submissionId = String(body.submissionId || "").trim();
    if (!ObjectId.isValid(submissionId)) {
      return NextResponse.json({ error: "Invalid submissionId." }, { status: 400 });
    }

    const db = await getDb();
    const sub = await db
      .collection<SubmissionDocument>("submissions")
      .findOne({ _id: new ObjectId(submissionId) });
    if (!sub) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    const batch = await db.collection<BatchDocument>("batches").findOne({
      _id: sub.batchId,
      teacherId: teacher.userDoc._id,
    });
    if (!batch) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const score =
      body.score !== undefined && body.score !== "" && body.score !== null
        ? Number(body.score)
        : null;
    const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";
    const status = body.status === "returned" ? "returned" : "graded";

    const now = new Date();
    await db.collection<SubmissionDocument>("submissions").updateOne(
      { _id: sub._id },
      {
        $set: {
          score,
          feedback,
          status,
          gradedAt: now,
          updatedAt: now,
        },
      }
    );

    await recordAuditLog({
      actorId: teacher.userDoc._id,
      actorEmail: teacher.email,
      actorRole: "teacher",
      action: "teacher.review_assignment",
      targetCollection: "submissions",
      targetId: submissionId,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("teacher/assignments PATCH error:", err);
    return NextResponse.json({ error: "Failed to review submission." }, { status: 500 });
  }
}
