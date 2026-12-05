import React from "react";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { getCourseById } from "@/features/courses/services/course.service";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { CourseForm } from "@/features/courses/components/CourseForm";

export default async function AdminEditCoursePage(context: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdmin();
  if (!admin) {
    redirect("/signin");
  }

  const { id } = await context.params;
  const course = await getCourseById(id);
  if (!course) {
    notFound();
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title="Edit Course"
        description={course.title}
        actions={
          <Link
            href={`/admin/courses/${course.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Course Details
          </Link>
        }
      />

      <CourseForm mode="edit" initialCourse={course} />
    </div>
  );
}
