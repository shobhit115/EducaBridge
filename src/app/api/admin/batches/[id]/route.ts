import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { updateCourseBatch } from "@/features/batches/services/batch.service";
import { recordAuditLog } from "@/services/audit.service";
import type { BatchStatus, BatchType } from "@/models/batch";

export const dynamic = "force-dynamic";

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
