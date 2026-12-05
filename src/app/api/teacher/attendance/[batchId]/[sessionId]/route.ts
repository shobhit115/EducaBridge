import { NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth/session";
import {
  correctTeacherAttendance,
  getAttendanceSessionDetail,
  submitTeacherAttendance,
} from "@/features/teacher/attendance/services/attendance.service";
import type { AttendanceStatus } from "@/models/attendance";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ batchId: string; sessionId: string }> }
) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { batchId, sessionId } = await context.params;
  const detail = await getAttendanceSessionDetail({
    teacherId: teacher.userDoc._id,
    batchId,
    sessionId,
  });

  if (!detail) {
    return NextResponse.json(
      { error: "Session not found or not assigned to you." },
      { status: 403 }
    );
  }

  return NextResponse.json(detail);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ batchId: string; sessionId: string }> }
) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { batchId, sessionId } = await context.params;
    const body = await request.json();

    const result = await submitTeacherAttendance({
      teacherId: teacher.userDoc._id,
      teacherEmail: teacher.email,
      batchId,
      sessionId,
      entries: body.entries,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("teacher/attendance POST error:", err);
    return NextResponse.json({ error: "Failed to submit attendance." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ batchId: string; sessionId: string }> }
) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { batchId, sessionId } = await context.params;
    const body = await request.json();
    const studentId = String(body.studentId || "").trim();
    const updatedStatus = String(body.updatedStatus || "").trim() as AttendanceStatus;
    const reason = String(body.reason || "").trim();

    if (!["present", "absent", "late", "excused"].includes(updatedStatus)) {
      return NextResponse.json({ error: "Invalid attendance status." }, { status: 400 });
    }

    const result = await correctTeacherAttendance({
      teacherId: teacher.userDoc._id,
      teacherEmail: teacher.email,
      batchId,
      sessionId,
      studentId,
      updatedStatus,
      reason,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("teacher/attendance PATCH error:", err);
    return NextResponse.json({ error: "Failed to update attendance." }, { status: 500 });
  }
}
