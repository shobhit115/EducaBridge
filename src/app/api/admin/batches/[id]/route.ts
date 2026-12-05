import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import {
  extendBatchSchedule,
  getAdminBatchDetail,
  updateBatchRecurringSchedule,
  updateCourseBatch,
} from "@/features/batches/services/batch.service";
import { recordAuditLog } from "@/services/audit.service";
import type { BatchDocument, BatchStatus, BatchType, WeeklyScheduleSlot } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const detail = await getAdminBatchDetail(id);
    if (!detail) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (err) {
    console.error("admin/batches/[id] GET error:", err);
    return NextResponse.json({ error: "Failed to load batch details." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const raw = (await request.json()) as Record<string, unknown>;

    if (raw.action === "extend") {
      const result = await extendBatchSchedule({
        batchId: id,
        newEndDate: String(raw.newEndDate || ""),
      });
      await recordAuditLog({
        actorEmail: admin.email,
        actorRole: "admin",
        action: "admin.extend_batch_schedule",
        targetCollection: "batches",
        targetId: id,
        metadata: result,
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (raw.action === "update_schedule") {
      const result = await updateBatchRecurringSchedule({
        batchId: id,
        weeklySchedule: Array.isArray(raw.weeklySchedule)
          ? (raw.weeklySchedule as WeeklyScheduleSlot[])
          : [],
        holidays: Array.isArray(raw.holidays)
          ? raw.holidays.map((h) => String(h))
          : undefined,
        applyToFutureOnly: raw.applyToFutureOnly !== false,
        confirmWithAttendance: raw.confirmWithAttendance === true,
      });
      if (result.requiresConfirmation) {
        return NextResponse.json(result, { status: 409 });
      }
      await recordAuditLog({
        actorEmail: admin.email,
        actorRole: "admin",
        action: "admin.update_batch_schedule",
        targetCollection: "batches",
        targetId: id,
        metadata: result,
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (raw.action === "mark_holiday") {
      const dateStr = String(raw.date || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return NextResponse.json({ error: "Valid YYYY-MM-DD holiday date required." }, { status: 400 });
      }
      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid batch id." }, { status: 400 });
      }
      const db = await getDb();
      const batchObjId = new ObjectId(id);
      const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
      const dayEnd = new Date(dayStart.getTime() + 24 * 3600 * 1000);
      await db.collection<BatchDocument>("batches").updateOne(
        { _id: batchObjId },
        { $addToSet: { holidays: dateStr }, $set: { updatedAt: new Date() } }
      );
      const cancelRes = await db.collection<ClassSessionDocument>("classSessions").updateMany(
        {
          batchId: batchObjId,
          status: "scheduled",
          scheduledAt: { $gte: dayStart, $lt: dayEnd },
        },
        { $set: { status: "cancelled", updatedAt: new Date() } }
      );
      return NextResponse.json({ success: true, cancelledSessions: cancelRes.modifiedCount });
    }

    const payload: Record<string, unknown> = {};
    if (raw.batchName !== undefined) payload.batchName = String(raw.batchName).trim();
    if (raw.batchType !== undefined) payload.batchType = String(raw.batchType) as BatchType;
    if (raw.schedule !== undefined) payload.schedule = String(raw.schedule).trim();
    if (raw.classTimings !== undefined) payload.classTimings = String(raw.classTimings).trim();
    if (raw.timezone !== undefined) payload.timezone = String(raw.timezone).trim();
    if (raw.startDate !== undefined) payload.startDate = raw.startDate ? String(raw.startDate) : null;
    if (raw.endDate !== undefined) payload.endDate = raw.endDate ? String(raw.endDate) : null;
    if (raw.teacherId !== undefined) payload.teacherId = raw.teacherId ? String(raw.teacherId) : null;
    if (raw.capacity !== undefined) payload.capacity = Number(raw.capacity);
    if (raw.price !== undefined) {
      payload.price = raw.price === "" || raw.price === null ? null : Number(raw.price);
    }
    if (raw.meetingLink !== undefined) payload.meetingLink = raw.meetingLink ? String(raw.meetingLink).trim() : null;
    if (raw.status !== undefined) payload.status = String(raw.status) as BatchStatus;

    const updated = await updateCourseBatch(id, payload);
    if (!updated) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.update_batch",
      targetCollection: "batches",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("admin/batches/[id] PATCH error:", err);
    const message = err instanceof Error ? err.message : "Failed to update batch.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
