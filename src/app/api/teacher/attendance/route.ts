import { NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth/session";
import { getTeacherAttendanceOverview } from "@/features/teacher/attendance/services/attendance.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getTeacherAttendanceOverview(teacher.userDoc._id);
    return NextResponse.json(data);
  } catch (err) {
    console.error("teacher/attendance GET error:", err);
    return NextResponse.json({ error: "Failed to load attendance overview." }, { status: 500 });
  }
}
