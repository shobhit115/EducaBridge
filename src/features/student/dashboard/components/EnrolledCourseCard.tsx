import React from "react";
import Link from "next/link";
import { Calendar, UserCheck, ArrowRight, Globe2 } from "lucide-react";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";
import type { StudentClassSessionDTO } from "../../types/student.types";
import { getLanguageVisual } from "@/features/courses/constants/language-visuals";

interface EnrolledCourseCardProps {
  enrollment: StudentEnrollmentDTO & { nextClass?: StudentClassSessionDTO | null };
}

export function EnrolledCourseCard({ enrollment }: EnrolledCourseCardProps) {
  const { course, batch, nextClass } = enrollment;
  const visual = getLanguageVisual(course?.language, course?.title ?? batch?.batchName);
  const isActive = enrollment.enrollmentStatus === "active";

  return (
    <article
      className={`group relative rounded-3xl border border-slate-200/80 ${visual.hoverBorder} ${visual.cardBg} p-5 shadow-xs hover:shadow-xl hover:shadow-[#09265D]/[0.07] hover:-translate-y-1 transition-all duration-300 overflow-clip flex flex-col justify-between gap-4`}
    >
      {/* Top-Right Batch Code Pill */}
      {batch?.batchCode && (
        <span className="absolute top-4 right-4 z-10 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/90 text-[#2458CC] border border-[#2458CC]/20 shadow-2xs">
          {batch.batchCode}
        </span>
      )}

      <div className="flex items-stretch justify-between gap-3">
        <div className="relative z-10 flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 font-bold capitalize ${
                isActive ? "text-emerald-700" : "text-slate-600"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  isActive ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />
              {enrollment.enrollmentStatus}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className={`font-bold uppercase tracking-wider ${visual.accentText}`}>
              {course?.language}
              {course?.level ? ` · ${course.level}` : ""}
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-black text-[#09265D] leading-snug line-clamp-2">
            {course?.title || batch?.batchName || "Course"}
          </h3>

          {batch && (
            <div className="space-y-1 text-xs text-slate-600 pt-0.5">
              <p className="font-semibold text-slate-700">{batch.batchName}</p>
              <p className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
                <span className="truncate">{batch.teacher?.fullName || "Instructor TBA"}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
                <span className="truncate">
                  {nextClass
                    ? `Next: ${new Date(nextClass.scheduledAt).toLocaleDateString()} at ${new Date(
                        nextClass.scheduledAt
                      ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                    : `${batch.schedule} • ${batch.classTimings}`}
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Right-Side Blended Landmark SVG */}
        <div className="relative z-0 w-24 sm:w-28 shrink-0 self-end -mr-2 -mb-1 flex items-end justify-end">
          {visual.symbolSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={visual.symbolSrc}
              alt=""
              width={120}
              height={120}
              className="w-full h-28 sm:h-32 object-contain object-bottom transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.06]"
            />
          ) : course?.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={course.thumbnail}
              alt=""
              className="w-full h-28 sm:h-32 object-contain object-bottom"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-[#2458CC]/10 flex items-center justify-center text-[#2458CC]">
              <Globe2 className="w-8 h-8" />
            </div>
          )}
        </div>
      </div>

      <footer className="relative z-10 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
        {enrollment.progressPercent > 0 ? (
          <div className="flex-1 min-w-28 space-y-1">
            <div className="flex justify-between text-[11px] font-semibold text-slate-500">
              <span>Progress</span>
              <span>{enrollment.progressPercent}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/80 overflow-hidden">
              <div
                className="h-full bg-[#2458CC] rounded-full"
                style={{ width: `${Math.min(100, enrollment.progressPercent)}%` }}
              />
            </div>
          </div>
        ) : (
          <span className="text-xs text-slate-500">Enrolled</span>
        )}

        <Link
          href={`/student/my-courses/${enrollment.id}`}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#09265D] ${visual.ctaHover} text-white text-xs font-bold transition-colors`}
        >
          <span>View Course</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </footer>
    </article>
  );
}
