import { NextResponse } from "next/server";
import { getPublishedCourseBySlug } from "@/features/courses/services/course.service";
import { listBatchesForCourse } from "@/features/batches/services/batch.service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const course = await getPublishedCourseBySlug(slug);
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    // Show only open batches with available seats on public/student course pages
    const allBatches = await listBatchesForCourse(course.id, { includeMeetingLink: false });
    const visibleBatches = allBatches.filter(
      (b) => b.status === "open" && b.availableSeats > 0
    );

    return NextResponse.json({ course, batches: visibleBatches });
  } catch (err) {
    console.error("courses/[slug] GET error:", err);
    return NextResponse.json({ error: "Failed to load course details." }, { status: 500 });
  }
}
