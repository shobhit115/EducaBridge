import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth/session";
import { getStudentEnrollments } from "@/features/enrollments/services/enrollment.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await requireStudent();
  if (!student) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (!student.userDoc._id) {
      return NextResponse.json({ active: [], history: [] });
    }
    const data = await getStudentEnrollments(student.userDoc._id);
    return NextResponse.json(data);
  } catch (err) {
    console.error("student/my-courses GET error:", err);
    return NextResponse.json({ error: "Failed to load your courses." }, { status: 500 });
  }
}
