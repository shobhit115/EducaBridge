import { NextResponse } from "next/server";
import { listCourses } from "@/features/courses/services/course.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const minPriceParam = searchParams.get("minPrice");
    const maxPriceParam = searchParams.get("maxPrice");

    const result = await listCourses(
      {
        search: searchParams.get("search") || undefined,
        language: searchParams.get("language") || undefined,
        courseType: searchParams.get("courseType") || undefined,
        level: searchParams.get("level") || undefined,
        minPrice: minPriceParam ? Number(minPriceParam) : undefined,
        maxPrice: maxPriceParam ? Number(maxPriceParam) : undefined,
        page: Number(searchParams.get("page") || 1),
        limit: Number(searchParams.get("limit") || 12),
      },
      { includeUnpublished: false }
    );

    return NextResponse.json(result);
  } catch (err) {
    console.error("courses GET error:", err);
    return NextResponse.json({ error: "Failed to load courses." }, { status: 500 });
  }
}
