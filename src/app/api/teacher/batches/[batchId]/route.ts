import { NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth/session";
import { getTeacherBatchDetail } from "@/features/teacher/services/teacher-batch.service";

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
