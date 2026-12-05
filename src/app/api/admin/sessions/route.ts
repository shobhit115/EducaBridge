import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument, ClassSessionStatus } from "@/models/classSession";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { NotificationDocument } from "@/models/notification";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const batchId = searchParams.get("batchId")?.trim();
    const filter: Record<string, unknown> = {};
    if (batchId) {
      if (!ObjectId.isValid(batchId)) {
        return NextResponse.json({ error: "Invalid batchId." }, { status: 400 });
      }
      filter.batchId = new ObjectId(batchId);
    }

    const db = await getDb();
    const sessions = await db
      .collection<ClassSessionDocument>("classSessions")
      .find(filter)
      .sort({ scheduledAt: 1 })
      .toArray();

    return NextResponse.json({
      sessions: sessions.map((s) => ({
        id: s._id!.toHexString(),
        batchId: s.batchId.toHexString(),
        teacherId: s.teacherId.toHexString(),
        title: s.title,
        topic: s.topic || "",
        scheduledAt: s.scheduledAt.toISOString(),
        durationMinutes: s.durationMinutes,
        meetingUrl: s.meetingUrl || "",
        status: s.status,
        attendanceStatus: s.attendanceStatus || "pending",
      })),
    });
  } catch (err) {
    console.error("admin/sessions GET error:", err);
    return NextResponse.json({ error: "Failed to load sessions." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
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
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    const scheduledAt = new Date(scheduledAtRaw);
    if (!scheduledAtRaw || Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ error: "Valid scheduledAt is required." }, { status: 400 });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 360) {
      return NextResponse.json(
        { error: "durationMinutes must be between 15 and 360." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const batch = await db
      .collection<BatchDocument>("batches")
      .findOne({ _id: new ObjectId(batchId) });
    if (!batch) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }
    if (!batch.teacherId) {
      return NextResponse.json(
        { error: "Assign a teacher to this batch before scheduling sessions." },
        { status: 400 }
      );
    }

    const now = new Date();
    const doc: ClassSessionDocument = {
      batchId: batch._id!,
      teacherId: batch.teacherId,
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
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.session_created",
      targetCollection: "classSessions",
      targetId: insertRes.insertedId.toHexString(),
      metadata: { batchId, title, scheduledAt: scheduledAt.toISOString() },
    });

    return NextResponse.json(
      { success: true, sessionId: insertRes.insertedId.toHexString() },
      { status: 201 }
    );
  } catch (err) {
    console.error("admin/sessions POST error:", err);
    return NextResponse.json({ error: "Failed to create session." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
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

    const update: Record<string, unknown> = { updatedAt: new Date() };
    let auditAction = "admin.session_updated";

    if (typeof body.title === "string" && body.title.trim()) {
      update.title = body.title.trim();
    }
    if (typeof body.topic === "string") {
      update.topic = body.topic.trim();
    }
    if (typeof body.scheduledAt === "string" && body.scheduledAt.trim()) {
      const nextDate = new Date(body.scheduledAt);
      if (Number.isNaN(nextDate.getTime())) {
        return NextResponse.json({ error: "Invalid scheduledAt." }, { status: 400 });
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
    if (
      typeof body.status === "string" &&
      ["scheduled", "live", "completed", "cancelled"].includes(body.status)
    ) {
      update.status = body.status as ClassSessionStatus;
      if (body.status === "cancelled") auditAction = "admin.session_cancelled";
      if (body.status === "completed") {
        update.conductedAt = new Date();
        auditAction = "admin.session_completed";
      }
    }

    await db
      .collection<ClassSessionDocument>("classSessions")
      .updateOne({ _id: session._id }, { $set: update });

    // Notify enrolled students & assigned teacher on reschedule or cancellation
    if (update.scheduledAt || update.status === "cancelled") {
      const enrollments = await db
        .collection<EnrollmentDocument>("enrollments")
        .find({
          batchId: session.batchId,
          $or: [{ enrollmentStatus: "active" }, { status: "active" }],
        })
        .toArray();
      const recipientIds = new Set<string>(
        enrollments.map((e) => e.studentId.toHexString())
      );
      if (session.teacherId) {
        recipientIds.add(session.teacherId.toHexString());
      }
      const now = new Date();
      const title =
        update.status === "cancelled"
          ? `Class Cancelled: ${session.title}`
          : `Class Rescheduled: ${session.title}`;
      const message =
        update.status === "cancelled"
          ? `The session "${session.title}" scheduled for ${session.scheduledAt.toLocaleString()} has been cancelled.`
          : `The session "${session.title}" has been rescheduled to ${(update.scheduledAt as Date).toLocaleString()}.`;

      const notifDocs: NotificationDocument[] = Array.from(recipientIds).map((uid) => ({
        userId: new ObjectId(uid),
        title,
        message,
        channel: "dashboard",
        isRead: false,
        createdAt: now,
        updatedAt: now,
      }));
      if (notifDocs.length > 0) {
        await db.collection<NotificationDocument>("notifications").insertMany(notifDocs);
      }
    }

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: auditAction,
      targetCollection: "classSessions",
      targetId: sessionId,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("admin/sessions PATCH error:", err);
    return NextResponse.json({ error: "Failed to update session." }, { status: 500 });
  }
}
