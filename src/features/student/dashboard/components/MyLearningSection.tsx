"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";
import type { StudentClassSessionDTO } from "../../types/student.types";
import { SectionHeader } from "@/components/student/shared/SectionHeader";
import { EnrolledCourseCard } from "./EnrolledCourseCard";

interface MyLearningSectionProps {
  enrollments: (StudentEnrollmentDTO & { nextClass?: StudentClassSessionDTO | null })[];
}

export function MyLearningSection({ enrollments }: MyLearningSectionProps) {
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(enrollments.length / pageSize));
  const visible = enrollments.slice((page - 1) * pageSize, page * pageSize);

  return (
    <section className="space-y-4">
      <SectionHeader
        title="My Learning"
        subtitle={`You are enrolled in ${enrollments.length} active courses`}
        action={
          <Link
            href="/student/my-courses"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2458CC] hover:text-[#09265D]"
          >
            <span>View All Courses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {visible.map((enrollment) => (
          <EnrolledCourseCard key={enrollment.id} enrollment={enrollment} />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-50 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
}
