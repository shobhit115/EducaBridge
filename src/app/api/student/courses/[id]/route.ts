import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth/session";
import { getEnrolledCourseLearningDetail } from "@/features/student/services/student-course.service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const detail = await getEnrolledCourseLearningDetail(student.userDoc._id, id);
  if (!detail) {
    return NextResponse.json(
      { error: "You do not have access to this course enrolment." },
      { status: 403 }
    );
  }

  return NextResponse.json(detail);
}
