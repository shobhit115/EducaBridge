import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { createBatch, listBatchesWithDetails } from "@/services/batch.service";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { language, level, teacherId, schedule, maxStudents, meetingLink } = await request.json();
    if (!language || !level) {
      return NextResponse.json({ error: "Language and level are required." }, { status: 400 });
    }

    const batch = await createBatch({
      language,
      level,
      teacherId: teacherId || null,
      schedule,
      maxStudents: Number(maxStudents) || 15,
      meetingLink: meetingLink || null,
    });

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.create_batch",
      targetCollection: "batches",
      targetId: batch._id!.toHexString(),
      metadata: { code: batch.code, language: batch.language, level: batch.level },
    });

    return NextResponse.json({
      success: true,
      batch: {
        id: batch._id!.toHexString(),
        code: batch.batchCode || batch.code || "",
        language: batch.language,
        level: batch.level,
        teacher_id: batch.teacherId?.toHexString() ?? null,
        schedule: batch.schedule,
        max_students: batch.capacity,
        meeting_link: batch.meetingLink ?? null,
        status: batch.status,
      },
    });
  } catch (err) {
    console.error("create-batch error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const batches = await listBatchesWithDetails();
    return NextResponse.json({ batches });
  } catch (err) {
    console.error("list-batches error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
