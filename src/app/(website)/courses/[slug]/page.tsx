import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPublicCourseBySlug } from "@/features/courses/services/course.service";
import { listBatchesForCourse } from "@/features/batches/services/batch.service";
import { CourseDetails } from "@/features/courses/components/CourseDetails";
import { getServerUser } from "@/lib/auth/session";
import PublicCourseBuyPanel from "./PublicCourseBuyPanel";

export const dynamic = "force-dynamic";

export default async function PublicCourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getPublicCourseBySlug(slug);

  if (!course) {
    notFound();
  }

  const [allBatches, user] = await Promise.all([
    course.status === "published"
      ? listBatchesForCourse(course.id, { includeMeetingLink: false })
      : Promise.resolve([]),
    getServerUser(),
  ]);

  const visibleBatches = allBatches.filter(
    (b) => b.status === "open" || b.status === "upcoming" || b.status === "full"
  );

  return (
    <div className="bg-slate-50/50 py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Link
          href={`/courses?language=${encodeURIComponent(course.language)}`}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#09265D] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Courses</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2">
            <CourseDetails course={course} />
          </div>

          <PublicCourseBuyPanel
            course={course}
            batches={visibleBatches}
            isLoggedIn={Boolean(user)}
            userRole={user?.role ?? null}
          />
        </div>
      </div>
    </div>
  );
}
