import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth/session";
import { getStudentAttendance } from "@/features/student/services/student-attendance.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getStudentAttendance(student.userDoc._id);
    return NextResponse.json(data);
  } catch (err) {
    console.error("student/attendance GET error:", err);
    return NextResponse.json(
      { error: "Failed to load attendance." },
      { status: 500 }
    );
  }
}
