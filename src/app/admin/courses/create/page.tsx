import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { CourseForm } from "@/features/courses/components/CourseForm";

export default async function AdminCreateCoursePage() {
  const admin = await requireAdmin();
  if (!admin) {
    redirect("/signin");
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title="Create New Course"
        description="Follow the 4-step wizard to configure language, structure, pricing, and preview before saving."
        actions={
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Courses
          </Link>
        }
      />

      <CourseForm mode="create" />
    </div>
  );
}
