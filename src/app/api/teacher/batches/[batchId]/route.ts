import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireTeacher } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import { getTeacherBatchDetail } from "@/features/teacher/services/teacher-batch.service";
import type { BatchDocument } from "@/models/batch";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ batchId: string }> }
) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { batchId } = await context.params;
  const detail = await getTeacherBatchDetail(teacher.userDoc, batchId);
  if (!detail) {
    return NextResponse.json(
      { error: "Batch not found or not assigned to you." },
      { status: 403 }
    );
  }

  return NextResponse.json(detail);
}

/** Teachers may update ONLY the live classroom meeting link of their own batch. */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ batchId: string }> }
) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { batchId } = await context.params;
    if (!ObjectId.isValid(batchId)) {
      return NextResponse.json({ error: "Invalid batchId." }, { status: 400 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    if (!("meetingLink" in body)) {
      return NextResponse.json(
        { error: "Teachers can only update the batch meeting link." },
        { status: 403 }
      );
    }

    const meetingLink = body.meetingLink ? String(body.meetingLink).trim() : null;
    const db = await getDb();
    const batchObjId = new ObjectId(batchId);
    const updated = await db.collection<BatchDocument>("batches").findOneAndUpdate(
      { _id: batchObjId, teacherId: teacher.userDoc._id },
      { $set: { meetingLink, updatedAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Batch not found or not assigned to you." },
        { status: 403 }
      );
    }

    await db.collection("classSessions").updateMany(
      { batchId: batchObjId, status: "scheduled" },
      { $set: { meetingUrl: meetingLink || "", updatedAt: new Date() } }
    );

    return NextResponse.json({ success: true, meetingLink });
  } catch (err) {
    console.error("teacher/batches/[batchId] PATCH error:", err);
    return NextResponse.json({ error: "Failed to update meeting link." }, { status: 500 });
  }
}
