import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth/session";
import {
  getStudentAssignments,
  submitStudentAssignment,
} from "@/features/student/services/student-assignment.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const assignments = await getStudentAssignments(student.userDoc._id);
    return NextResponse.json({ assignments });
  } catch (err) {
    console.error("student/assignments GET error:", err);
    return NextResponse.json({ error: "Failed to load assignments." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const assignmentId = String(body.assignmentId || "").trim();
    const content = String(body.content || "").trim();
    const fileUrl = body.fileUrl ? String(body.fileUrl).trim() : undefined;

    if (!assignmentId || content.length < 3) {
      return NextResponse.json(
        { error: "Please enter your assignment response." },
        { status: 400 }
      );
    }

    const result = await submitStudentAssignment({
      studentId: student.userDoc._id,
      assignmentId,
      content,
      fileUrl,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("student/assignments POST error:", err);
    return NextResponse.json({ error: "Failed to submit assignment." }, { status: 500 });
  }
}
