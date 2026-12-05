import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import {
  enrollStudentInBatch,
  listStudentsInBatch,
  removeStudentFromBatch,
} from "@/services/enrollment.service";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

// Add student to batch
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { batchId, studentId } = await request.json();
    if (!batchId || !studentId) {
      return NextResponse.json({ error: "batchId and studentId are required." }, { status: 400 });
    }

    const result = await enrollStudentInBatch(batchId, studentId);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.enroll_student",
      targetCollection: "enrollments",
      metadata: { batchId, studentId },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("batch-students POST error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

// Remove student from batch
export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { batchId, studentId } = await request.json();
    if (!batchId || !studentId) {
      return NextResponse.json({ error: "batchId and studentId are required." }, { status: 400 });
    }

    await removeStudentFromBatch(batchId, studentId);

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.remove_student_from_batch",
      targetCollection: "enrollments",
      metadata: { batchId, studentId },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("batch-students DELETE error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

// List students in a batch
export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const batchId = searchParams.get("batchId");
  if (!batchId) {
    return NextResponse.json({ error: "batchId is required." }, { status: 400 });
  }

  try {
    const students = await listStudentsInBatch(batchId);
    return NextResponse.json({ students });
  } catch (err) {
    console.error("batch-students GET error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
