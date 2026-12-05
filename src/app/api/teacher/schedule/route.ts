import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireTeacher } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";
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
    if (typeof body.notes === "string") {
      update.notes = body.notes.trim().slice(0, 1000);
    }
    if (body.markConducted === true && session.status !== "cancelled") {
      update.status = "completed";
      update.conductedAt = new Date();
    }

    await db
      .collection<ClassSessionDocument>("classSessions")
      .updateOne({ _id: session._id }, { $set: update });

    if (body.markConducted === true) {
      await recordAuditLog({
        actorId: teacher.userDoc._id,
        actorEmail: teacher.email,
        actorRole: "teacher",
        action: "teacher.session_completed",
        targetCollection: "classSessions",
        targetId: sessionId,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("teacher/schedule PATCH error:", err);
    return NextResponse.json({ error: "Failed to update session." }, { status: 500 });
  }
}
