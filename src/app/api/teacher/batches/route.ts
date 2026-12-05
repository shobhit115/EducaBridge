import { NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth/session";
import { listTeacherAssignedBatches } from "@/features/teacher/services/teacher-batch.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const batches = await listTeacherAssignedBatches(teacher.userDoc._id);
    return NextResponse.json({ batches });
  } catch (err) {
    console.error("teacher/batches GET error:", err);
    return NextResponse.json({ error: "Failed to load batches." }, { status: 500 });
  }
}
