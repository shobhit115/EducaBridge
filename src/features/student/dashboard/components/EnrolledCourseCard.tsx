import React from "react";
import Link from "next/link";
import { Calendar, Clock, UserCheck, ArrowRight, Globe2 } from "lucide-react";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";
import type { StudentClassSessionDTO } from "../../types/student.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

interface EnrolledCourseCardProps {
  enrollment: StudentEnrollmentDTO & { nextClass?: StudentClassSessionDTO | null };
}

export function EnrolledCourseCard({ enrollment }: EnrolledCourseCardProps) {
  const { course, batch, nextClass } = enrollment;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs hover:shadow-md transition-shadow flex flex-col">
      <div className="relative h-32 bg-gradient-to-r from-[#09265D] to-[#2458CC] flex items-center justify-center">
        {course?.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <Globe2 className="w-8 h-8 text-blue-200" />
        )}
        <div className="absolute top-2.5 right-2.5">
          <StatusBadge status={enrollment.enrollmentStatus} />
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-[#2458CC] uppercase">
            {course?.language} • {course?.level}
          </p>
          <h3 className="text-base font-bold text-[#09265D] line-clamp-2">
            {course?.title || batch?.batchName || "Course"}
          </h3>

          {batch && (
            <div className="space-y-1 text-xs text-slate-600 pt-1">
              <p className="font-semibold text-slate-700">{batch.batchName}</p>
              <p className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#2458CC]" />
                {batch.teacher?.fullName || "Instructor TBA"}
              </p>
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                {nextClass
                  ? `Next: ${new Date(nextClass.scheduledAt).toLocaleDateString()} at ${new Date(
                      nextClass.scheduledAt
                    ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : `${batch.schedule} • ${batch.classTimings}`}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          {enrollment.progressPercent > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                <span>Progress</span>
                <span>{enrollment.progressPercent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#2458CC] rounded-full"
                  style={{ width: `${Math.min(100, enrollment.progressPercent)}%` }}
                />
              </div>
            </div>
          )}

          <Link
            href={`/student/my-courses/${enrollment.id}`}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold transition-colors"
          >
            <span>View Course</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
