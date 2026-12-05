import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth/session";
import { getStudentSchedule } from "@/features/student/services/student-schedule.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getStudentSchedule(student.userDoc._id);
    return NextResponse.json(data);
  } catch (err) {
    console.error("student/schedule GET error:", err);
    return NextResponse.json({ error: "Failed to load schedule." }, { status: 500 });
  }
}
