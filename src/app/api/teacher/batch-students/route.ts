import { NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth/session";
import { getBatchById } from "@/services/batch.service";
import { listStudentsInBatch } from "@/services/enrollment.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const teacher = await requireTeacher();
  if (!teacher) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const batchId = searchParams.get("batchId");
  if (!batchId) {
    return NextResponse.json({ error: "batchId is required." }, { status: 400 });
  }

  try {
    const batch = await getBatchById(batchId);
    if (!batch) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }

    // Security: ensure teacher only accesses batches assigned to them
    if (
      !batch.teacherId ||
      !teacher.userDoc._id ||
      !batch.teacherId.equals(teacher.userDoc._id)
    ) {
      return NextResponse.json({ error: "Forbidden: batch not assigned to you." }, { status: 403 });
    }

    const students = await listStudentsInBatch(batchId);
    return NextResponse.json({ students });
  } catch (err) {
    console.error("teacher/batch-students GET error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
