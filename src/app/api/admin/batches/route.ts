import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import { validateBatchPayload } from "@/features/batches/schemas/batch.schema";
import {
  createCourseBatch,
  listBatchesForCourse,
} from "@/features/batches/services/batch.service";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";
import type { UserDocument } from "@/models/user";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");

  try {
    if (courseId) {
      const batches = await listBatchesForCourse(courseId, { includeMeetingLink: true });
      return NextResponse.json({ batches });
    }

    const db = await getDb();
    const allBatches = await db
      .collection<BatchDocument>("batches")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    const courseIds = allBatches
      .map((b) => b.courseId)
      .filter((id): id is ObjectId => Boolean(id));
    const teacherIds = allBatches
      .map((b) => b.teacherId)
      .filter((id): id is ObjectId => Boolean(id));

    const [courses, teachers] = await Promise.all([
      courseIds.length
        ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray()
        : [],
      teacherIds.length
        ? db.collection<UserDocument>("users").find({ _id: { $in: teacherIds } }).toArray()
        : [],
    ]);

    const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));
    const teacherMap = new Map(teachers.map((t) => [t._id!.toHexString(), t]));

    const formatted = allBatches.map((b) => {
      const c = b.courseId ? courseMap.get(b.courseId.toHexString()) : undefined;
      const t = b.teacherId ? teacherMap.get(b.teacherId.toHexString()) : undefined;
      const capacity = b.capacity ?? 15;
      const enrolledCount = b.enrolledCount ?? 0;

      return {
        id: b._id!.toHexString(),
        courseId: b.courseId ? b.courseId.toHexString() : null,
        courseTitle: c?.title || `${b.language} ${b.level}`,
        batchName: b.batchName || b.batchCode || b.code || "Batch",
        batchCode: b.batchCode || b.code || "",
        batchType: b.batchType || "weekday",
        language: b.language,
        level: b.level,
        startDate: b.startDate ? b.startDate.toISOString() : null,
        endDate: b.endDate ? b.endDate.toISOString() : null,
        schedule: b.schedule,
        classTimings: b.classTimings || b.schedule,
        timezone: b.timezone || "IST (UTC+5:30)",
        teacherId: b.teacherId ? b.teacherId.toHexString() : null,
        teacher: t
          ? { id: t._id!.toHexString(), fullName: t.fullName, email: t.email }
          : null,
        capacity,
        enrolledCount,
        availableSeats: Math.max(0, capacity - enrolledCount),
        price: b.price ?? c?.basePrice ?? null,
        meetingLink: b.meetingLink ?? null,
        status: b.status,
        createdAt: b.createdAt.toISOString(),
        updatedAt: (b.updatedAt ?? b.createdAt).toISOString(),
      };
    });

    const summary = {
      total: formatted.length,
      open: formatted.filter((b) => b.status === "open").length,
      ongoing: formatted.filter((b) => b.status === "ongoing").length,
      completed: formatted.filter((b) => b.status === "completed").length,
      full: formatted.filter((b) => b.status === "full" || b.availableSeats === 0).length,
    };

    return NextResponse.json({ summary, batches: formatted });
  } catch (err) {
    console.error("admin/batches GET error:", err);
    return NextResponse.json({ error: "Failed to load batches." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = (await request.json()) as Record<string, unknown>;
    const validation = validateBatchPayload(raw);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const batch = await createCourseBatch(validation.data);

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.create_course_batch",
      targetCollection: "batches",
      targetId: batch.id,
      metadata: { courseId: batch.courseId, batchCode: batch.batchCode },
    });

    return NextResponse.json({ success: true, batch }, { status: 201 });
  } catch (err) {
    console.error("admin/batches POST error:", err);
    const message = err instanceof Error ? err.message : "Failed to create batch.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
