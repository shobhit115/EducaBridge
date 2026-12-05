import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { validateCoursePayload } from "@/features/courses/schemas/course.schema";
import { createCourseRecord, listCourses } from "@/features/courses/services/course.service";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const result = await listCourses(
      {
        search: searchParams.get("search") || undefined,
        language: searchParams.get("language") || undefined,
        courseType: searchParams.get("courseType") || undefined,
        level: searchParams.get("level") || undefined,
        status: searchParams.get("status") || undefined,
        page: Number(searchParams.get("page") || 1),
        limit: Number(searchParams.get("limit") || 12),
      },
      { includeUnpublished: true }
    );

    return NextResponse.json(result);
  } catch (err) {
    console.error("admin/courses GET error:", err);
    return NextResponse.json({ error: "Failed to load courses." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = (await request.json()) as Record<string, unknown>;
    const validation = validateCoursePayload(raw);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const course = await createCourseRecord(validation.data, admin.email);

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.create_course",
      targetCollection: "courses",
      targetId: course.id,
      metadata: { title: course.title, slug: course.slug, status: course.status },
    });

    return NextResponse.json({ success: true, course }, { status: 201 });
  } catch (err) {
    console.error("admin/courses POST error:", err);
    const message = err instanceof Error ? err.message : "Failed to create course.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
