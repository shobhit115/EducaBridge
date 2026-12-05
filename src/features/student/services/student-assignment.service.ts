import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AssignmentDocument } from "@/models/assignment";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { SubmissionDocument } from "@/models/submission";
import type { UserDocument } from "@/models/user";
import { getStudentEnrollments } from "@/features/enrollments/services/enrollment.service";
import type { StudentAssignmentDTO, StudentAssignmentStatus } from "../types/student.types";

export async function getStudentAssignments(studentId: ObjectId): Promise<StudentAssignmentDTO[]> {
  const { active } = await getStudentEnrollments(studentId);
  if (active.length === 0) return [];

  const batchIds = active
    .map((e) => e.batchId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  const db = await getDb();
  const [assignmentsRaw, submissionsRaw] = await Promise.all([
    db
      .collection<AssignmentDocument>("assignments")
      .find({ batchId: { $in: batchIds } })
      .sort({ dueAt: 1 })
      .toArray(),
    db
      .collection<SubmissionDocument>("submissions")
      .find({ studentId, batchId: { $in: batchIds } })
      .toArray(),
  ]);

  const teacherIds = Array.from(
    new Set(assignmentsRaw.map((a) => a.teacherId.toHexString()))
  ).map((id) => new ObjectId(id));
  const teachers = teacherIds.length
    ? await db
        .collection<UserDocument>("users")
        .find({ _id: { $in: teacherIds } })
        .toArray()
    : [];
  const teacherMap = new Map(teachers.map((t) => [t._id!.toHexString(), t]));
  const enrollmentByBatch = new Map(active.map((e) => [e.batchId, e]));
  const subByAssignment = new Map(
    submissionsRaw.map((s) => [s.assignmentId.toHexString(), s])
  );

  const now = Date.now();
  return assignmentsRaw.map((a) => {
    const enr = enrollmentByBatch.get(a.batchId.toHexString());
    const teacher = teacherMap.get(a.teacherId.toHexString());
    const sub = subByAssignment.get(a._id!.toHexString());

    let submissionStatus: StudentAssignmentStatus = "pending";
    if (sub) {
      submissionStatus = sub.status === "graded" || sub.status === "returned" ? "reviewed" : "submitted";
    } else if (a.dueAt.getTime() < now) {
      submissionStatus = "overdue";
    }

    return {
      id: a._id!.toHexString(),
      batchId: a.batchId.toHexString(),
      batchName: enr?.batch?.batchName || "Batch",
      courseTitle: enr?.course?.title || "Course",
      teacherName: teacher?.fullName || enr?.batch?.teacher?.fullName || "Instructor",
      title: a.title,
      description: a.description,
      assignedAt: a.createdAt.toISOString(),
      dueAt: a.dueAt.toISOString(),
      maxScore: a.maxScore,
      attachmentUrl: a.attachmentUrl ?? null,
      submissionStatus,
      submittedAt: sub?.submittedAt ? sub.submittedAt.toISOString() : null,
      submissionContent: sub?.content ?? null,
      score: sub?.score ?? null,
      feedback: sub?.feedback ?? null,
    };
  });
}

export async function submitStudentAssignment(params: {
  studentId: ObjectId;
  assignmentId: string;
  content: string;
  fileUrl?: string;
}): Promise<{ success: true } | { success: false; error: string; status: number }> {
  if (!ObjectId.isValid(params.assignmentId)) {
    return { success: false, error: "Invalid assignmentId.", status: 400 };
  }

  const db = await getDb();
  const assignmentObjId = new ObjectId(params.assignmentId);
  const assignment = await db
    .collection<AssignmentDocument>("assignments")
    .findOne({ _id: assignmentObjId });

  if (!assignment) {
    return { success: false, error: "Assignment not found.", status: 404 };
  }

  // Server-side ownership check: student must have an active enrollment in assignment.batchId
  const enrollment = await db.collection<EnrollmentDocument>("enrollments").findOne({
    studentId: params.studentId,
    batchId: assignment.batchId,
    $or: [{ enrollmentStatus: "active" }, { status: "active" }],
  });

  if (!enrollment) {
    return {
      success: false,
      error: "Forbidden: you are not enrolled in this batch.",
      status: 403,
    };
  }

  const now = new Date();
  await db.collection<SubmissionDocument>("submissions").updateOne(
    { assignmentId: assignmentObjId, studentId: params.studentId },
    {
      $set: {
        batchId: assignment.batchId,
        content: params.content.trim(),
        fileUrl: params.fileUrl?.trim() || null,
        status: "submitted",
        submittedAt: now,
        updatedAt: now,
      },
      $setOnInsert: {
        assignmentId: assignmentObjId,
        studentId: params.studentId,
        createdAt: now,
      },
    },
    { upsert: true }
  );

  return { success: true };
}
