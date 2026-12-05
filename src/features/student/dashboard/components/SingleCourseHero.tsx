import React from "react";
import Link from "next/link";
import { Calendar, Clock, UserCheck, ArrowRight, Globe2 } from "lucide-react";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";
import type { StudentClassSessionDTO } from "../../types/student.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

interface SingleCourseHeroProps {
  enrollment: StudentEnrollmentDTO & { nextClass?: StudentClassSessionDTO | null };
}

export function SingleCourseHero({ enrollment }: SingleCourseHeroProps) {
  const { course, batch } = enrollment;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs grid grid-cols-1 lg:grid-cols-3">
      <div className="relative h-44 lg:h-auto bg-gradient-to-br from-[#09265D] to-[#2458CC] flex items-center justify-center">
        {course?.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center text-white p-6">
            <Globe2 className="w-10 h-10 mx-auto mb-2 text-blue-200" />
            <p className="text-xs font-bold uppercase tracking-wider text-blue-100">
              {course?.language || "Language Course"}
            </p>
          </div>
        )}
      </div>

      <div className="lg:col-span-2 p-5 sm:p-6 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#2458CC] uppercase">
              {course?.language} • {course?.level}
            </span>
            <StatusBadge status={enrollment.enrollmentStatus} />
          </div>

          <h2 className="text-xl font-bold text-[#09265D]">
            {course?.title || batch?.batchName || "Active Course"}
          </h2>

          {batch && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs text-slate-600">
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                <span>
                  <strong className="text-[#09265D]">Batch:</strong> {batch.batchName}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#2458CC]" />
                <span>
                  <strong className="text-[#09265D]">Instructor:</strong>{" "}
                  {batch.teacher?.fullName || "Assigned Soon"}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                <span>
                  {batch.schedule} • {batch.classTimings}
                </span>
              </p>
              {(batch.startDate || batch.endDate) && (
                <p className="text-slate-500">
                  {batch.startDate ? new Date(batch.startDate).toLocaleDateString() : "TBA"} –{" "}
                  {batch.endDate ? new Date(batch.endDate).toLocaleDateString() : "Ongoing"}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          {enrollment.progressPercent > 0 ? (
            <div className="flex-1 min-w-40 max-w-xs space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                <span>Course Progress</span>
                <span>{enrollment.progressPercent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#2458CC] rounded-full"
                  style={{ width: `${Math.min(100, enrollment.progressPercent)}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="text-xs text-slate-400">Active cohort learning</span>
          )}

          <Link
            href={`/student/my-courses/${enrollment.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold transition-colors"
          >
            <span>View Course</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
