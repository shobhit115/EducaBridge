import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireTeacher } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument, ClassSessionStatus } from "@/models/classSession";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { NotificationDocument } from "@/models/notification";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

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

    if (!ObjectId.isValid(batchId)) {
      return NextResponse.json({ error: "Invalid batchId." }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ error: "Session title is required." }, { status: 400 });
    }
    const scheduledAt = new Date(scheduledAtRaw);
    if (!scheduledAtRaw || Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ error: "Valid date and time is required." }, { status: 400 });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 360) {
      return NextResponse.json(
        { error: "Duration must be between 15 and 360 minutes." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const batch = await db.collection<BatchDocument>("batches").findOne({
      _id: new ObjectId(batchId),
      teacherId: teacher.userDoc._id,
    });
    if (!batch) {
      return NextResponse.json(
        { error: "Batch not found or not assigned to you." },
        { status: 403 }
      );
    }

    const now = new Date();
    const endTime = new Date(scheduledAt.getTime() + durationMinutes * 60 * 1000);
    const sessionCount = await db
      .collection<ClassSessionDocument>("classSessions")
      .countDocuments({ batchId: batch._id! });

    const doc: ClassSessionDocument = {
      batchId: batch._id!,
      teacherId: teacher.userDoc._id,
      title,
      topic: topic || undefined,
      sessionNumber: sessionCount + 1,
      scheduledAt,
      endTime,
      durationMinutes,
      meetingUrl: batch.meetingLink || "",
      status: "scheduled",
      attendanceStatus: "pending",
      createdAt: now,
      updatedAt: now,
    };

    const insertRes = await db
      .collection<ClassSessionDocument>("classSessions")
      .insertOne(doc);

    await recordAuditLog({
      actorEmail: teacher.userDoc.email,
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
    console.error("teacher/sessions POST error:", err);
    return NextResponse.json({ error: "Failed to add session." }, { status: 500 });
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

    // Verify the teacher owns the parent batch
    const batch = await db.collection<BatchDocument>("batches").findOne({
      _id: session.batchId,
      teacherId: teacher.userDoc._id,
    });
    if (!batch) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof body.title === "string" && body.title.trim()) {
      update.title = body.title.trim();
    }
    if (typeof body.scheduledAt === "string" && body.scheduledAt.trim()) {
      const nextDate = new Date(body.scheduledAt);
      if (Number.isNaN(nextDate.getTime())) {
        return NextResponse.json({ error: "Invalid date and time." }, { status: 400 });
      }
      update.scheduledAt = nextDate;
      const dur = Number(body.durationMinutes ?? session.durationMinutes ?? 60);
      update.endTime = new Date(nextDate.getTime() + dur * 60 * 1000);
    }
    if (body.durationMinutes !== undefined) {
      const dur = Number(body.durationMinutes);
      if (!Number.isFinite(dur) || dur < 15 || dur > 360) {
        return NextResponse.json(
          { error: "Duration must be between 15 and 360 minutes." },
          { status: 400 }
        );
      }
      update.durationMinutes = dur;
    }
    if (
      typeof body.status === "string" &&
      ["scheduled", "completed", "cancelled"].includes(body.status)
    ) {
      update.status = body.status as ClassSessionStatus;
      if (body.status === "completed") {
        update.conductedAt = new Date();
      }
    }

    await db
      .collection<ClassSessionDocument>("classSessions")
      .updateOne({ _id: session._id }, { $set: update });

    // Notify enrolled students on reschedule or cancellation
    if (update.scheduledAt || update.status === "cancelled") {
      const enrollments = await db
        .collection<EnrollmentDocument>("enrollments")
        .find({
          batchId: session.batchId,
          $or: [{ enrollmentStatus: "active" }, { status: "active" }],
        })
        .toArray();
      if (enrollments.length > 0) {
        const now = new Date();
        const title =
          update.status === "cancelled"
            ? `Class Cancelled: ${session.title}`
            : `Class Rescheduled: ${session.title}`;
        const message =
          update.status === "cancelled"
            ? `The session "${session.title}" scheduled for ${session.scheduledAt.toLocaleString()} has been cancelled.`
            : `The session "${session.title}" has been rescheduled to ${(update.scheduledAt as Date).toLocaleString()}.`;

        const notifDocs: NotificationDocument[] = enrollments.map((e) => ({
          userId: e.studentId,
          title,
          message,
          channel: "dashboard",
          isRead: false,
          createdAt: now,
          updatedAt: now,
        }));
        await db.collection<NotificationDocument>("notifications").insertMany(notifDocs);
      }
    }

    await recordAuditLog({
      actorEmail: teacher.userDoc.email,
      actorRole: "teacher",
      action: "teacher.session_updated",
      targetCollection: "classSessions",
      targetId: sessionId,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("teacher/sessions PATCH error:", err);
    return NextResponse.json({ error: "Failed to update session." }, { status: 500 });
  }
}
