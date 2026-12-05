import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { validateCoursePayload } from "@/features/courses/schemas/course.schema";
import {
  archiveOrDeleteCourse,
  getCourseById,
  updateCourseRecord,
  updateCourseStatus,
} from "@/features/courses/services/course.service";
import { listBatchesForCourse } from "@/features/batches/services/batch.service";
import { recordAuditLog } from "@/services/audit.service";
import type { CourseStatus } from "@/models/course";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const course = await getCourseById(id);
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  const batches = await listBatchesForCourse(id, { includeMeetingLink: true });
  return NextResponse.json({ course, batches });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const raw = (await request.json()) as Record<string, unknown>;

    // Quick status-only transition (publish / unpublish / archive)
    if (
      Object.keys(raw).length === 1 &&
      typeof raw.status === "string" &&
      ["draft", "published", "archived"].includes(raw.status)
    ) {
      const updated = await updateCourseStatus(id, raw.status as CourseStatus);
      if (!updated) {
        return NextResponse.json({ error: "Course not found." }, { status: 404 });
      }
      await recordAuditLog({
        actorEmail: admin.email,
        actorRole: "admin",
        action: `admin.course_status_${raw.status}`,
        targetCollection: "courses",
        targetId: id,
      });
      return NextResponse.json({ success: true, course: updated });
    }

    const validation = validateCoursePayload(raw);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const updated = await updateCourseRecord(id, validation.data);
    if (!updated) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.update_course",
      targetCollection: "courses",
      targetId: id,
      metadata: { title: updated.title, status: updated.status },
    });

    return NextResponse.json({ success: true, course: updated });
  } catch (err) {
    console.error("admin/courses/[id] PATCH error:", err);
    const message = err instanceof Error ? err.message : "Failed to update course.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const result = await archiveOrDeleteCourse(id);
    if (!result) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: `admin.${result.action}_course`,
      targetCollection: "courses",
      targetId: id,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error("admin/courses/[id] DELETE error:", err);
    return NextResponse.json({ error: "Failed to archive or delete course." }, { status: 500 });
  }
}
