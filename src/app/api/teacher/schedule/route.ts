import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireTeacher } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument, ClassSessionStatus } from "@/models/classSession";
import { getTeacherSchedule } from "@/features/teacher/services/teacher-schedule.service";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getTeacherSchedule(teacher.userDoc._id);
    return NextResponse.json(data);
  } catch (err) {
    console.error("teacher/schedule GET error:", err);
    return NextResponse.json({ error: "Failed to load schedule." }, { status: 500 });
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
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const scheduledAtRaw = String(body.scheduledAt || "").trim();
    const durationMinutes = Number(body.durationMinutes ?? 60);
    const meetingUrl = typeof body.meetingUrl === "string" ? body.meetingUrl.trim() : "";

    if (!ObjectId.isValid(batchId)) {
      return NextResponse.json({ error: "Invalid batchId." }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ error: "Session title is required." }, { status: 400 });
    }
    const scheduledAt = new Date(scheduledAtRaw);
    if (!scheduledAtRaw || Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ error: "Valid scheduledAt date/time is required." }, { status: 400 });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 360) {
      return NextResponse.json(
        { error: "durationMinutes must be between 15 and 360." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const batch = await db.collection<BatchDocument>("batches").findOne({
      _id: new ObjectId(batchId),
      teacherId: teacher.userDoc._id,
    });
    if (!batch) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const now = new Date();
    const doc: ClassSessionDocument = {
      batchId: batch._id!,
      teacherId: teacher.userDoc._id,
      title,
      topic: topic || undefined,
      scheduledAt,
      durationMinutes,
      meetingUrl: meetingUrl || batch.meetingLink || "",
      status: "scheduled",
      attendanceStatus: "pending",
      createdAt: now,
      updatedAt: now,
    };

    const insertRes = await db
      .collection<ClassSessionDocument>("classSessions")
      .insertOne(doc);

    await recordAuditLog({
      actorId: teacher.userDoc._id,
      actorEmail: teacher.email,
      actorRole: "teacher",
      action: "teacher.session_created",
      targetCollection: "classSessions",
      targetId: insertRes.insertedId.toHexString(),
      metadata: { batchId, title, scheduledAt: scheduledAt.toISOString() },
    });

    return NextResponse.json(
      { success: true, sessionId: insertRes.insertedId.toHexString() },
      { status: 201 }
    );
  } catch (err) {
    console.error("teacher/schedule POST error:", err);
    return NextResponse.json({ error: "Failed to create session." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const sessionId = String(body.sessionId || "").trim();
    if (!ObjectId.isValid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId." }, { status: 400 });
    }

    const db = await getDb();
    const session = await db
      .collection<ClassSessionDocument>("classSessions")
      .findOne({ _id: new ObjectId(sessionId) });

    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    // Verify batch ownership
    const batch = await db.collection<BatchDocument>("batches").findOne({
      _id: session.batchId,
      teacherId: teacher.userDoc._id,
    });
    if (!batch) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const update: Record<string, unknown> = { updatedAt: new Date() };
    let auditAction = "teacher.session_updated";

    if (typeof body.title === "string" && body.title.trim()) {
      update.title = body.title.trim();
    }
    if (typeof body.topic === "string") {
      update.topic = body.topic.trim();
    }
    if (typeof body.scheduledAt === "string" && body.scheduledAt.trim()) {
      const nextDate = new Date(body.scheduledAt);
      if (Number.isNaN(nextDate.getTime())) {
        return NextResponse.json({ error: "Invalid scheduledAt date." }, { status: 400 });
      }
      update.scheduledAt = nextDate;
    }
    if (body.durationMinutes !== undefined) {
      const dur = Number(body.durationMinutes);
      if (!Number.isFinite(dur) || dur < 15 || dur > 360) {
        return NextResponse.json(
          { error: "durationMinutes must be between 15 and 360." },
          { status: 400 }
        );
      }
      update.durationMinutes = dur;
    }
    if (typeof body.meetingUrl === "string") {
      update.meetingUrl = body.meetingUrl.trim();
    }
    if (typeof body.notes === "string") {
      update.notes = body.notes.trim().slice(0, 1000);
    }

    if (
      typeof body.status === "string" &&
      ["scheduled", "live", "completed", "cancelled"].includes(body.status)
    ) {
      update.status = body.status as ClassSessionStatus;
      if (body.status === "completed") {
        update.conductedAt = new Date();
        auditAction = "teacher.session_completed";
      } else if (body.status === "cancelled") {
        auditAction = "teacher.session_cancelled";
      }
    } else if (body.markConducted === true && session.status !== "cancelled") {
      update.status = "completed";
      update.conductedAt = new Date();
      auditAction = "teacher.session_completed";
    }

    await db
      .collection<ClassSessionDocument>("classSessions")
      .updateOne({ _id: session._id }, { $set: update });

    await recordAuditLog({
      actorId: teacher.userDoc._id,
      actorEmail: teacher.email,
      actorRole: "teacher",
      action: auditAction,
      targetCollection: "classSessions",
      targetId: sessionId,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("teacher/schedule PATCH error:", err);
    return NextResponse.json({ error: "Failed to update session." }, { status: 500 });
  }
}
