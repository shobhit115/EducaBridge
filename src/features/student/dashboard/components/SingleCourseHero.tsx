import React from "react";
import Link from "next/link";
import { Calendar, Clock, UserCheck, ArrowRight, Globe2 } from "lucide-react";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";
import type { StudentClassSessionDTO } from "../../types/student.types";
import { getLanguageVisual } from "@/features/courses/constants/language-visuals";

interface SingleCourseHeroProps {
  enrollment: StudentEnrollmentDTO & { nextClass?: StudentClassSessionDTO | null };
}

export function SingleCourseHero({ enrollment }: SingleCourseHeroProps) {
  const { course, batch } = enrollment;
  const visual = getLanguageVisual(course?.language, course?.title ?? batch?.batchName);
  const isActive = enrollment.enrollmentStatus === "active";

  return (
    <article
      className={`group relative rounded-3xl border border-slate-200/80 ${visual.cardBg} p-6 sm:p-7 shadow-xs overflow-clip flex flex-col sm:flex-row items-stretch justify-between gap-6`}
    >
      {/* Top-Right Batch Code Pill */}
      {batch?.batchCode && (
        <span className="absolute top-4 right-4 z-10 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/90 text-[#2458CC] border border-[#2458CC]/20 shadow-2xs">
          {batch.batchCode}
        </span>
      )}

      <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 font-bold capitalize ${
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
            <span className={`font-bold uppercase tracking-wider text-[11px] ${visual.accentText}`}>
              {course?.language}
              {course?.level ? ` · ${course.level}` : ""}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight">
            {course?.title || batch?.batchName || "Active Course"}
          </h2>

          {batch && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-slate-600">
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
                <span>
                  <strong className="text-[#09265D]">Batch:</strong> {batch.batchName}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
                <span>
                  <strong className="text-[#09265D]">Instructor:</strong>{" "}
                  {batch.teacher?.fullName || "Assigned Soon"}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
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

        <footer className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200/70">
          {enrollment.progressPercent > 0 ? (
            <div className="flex-1 min-w-40 max-w-xs space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                <span>Course Progress</span>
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
            <span className="text-xs text-slate-500">Active cohort learning</span>
          )}

          <Link
            href={`/student/my-courses/${enrollment.id}`}
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#09265D] ${visual.ctaHover} text-white text-xs font-bold transition-colors`}
          >
            <span>View Course</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </footer>
      </div>

      {/* Right-Side Blended Landmark SVG */}
      <div className="relative z-0 w-36 sm:w-44 shrink-0 self-end mx-auto sm:mx-0 -mb-6 sm:-mb-7 flex items-end justify-center sm:justify-end">
        {visual.symbolSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={visual.symbolSrc}
            alt=""
            width={180}
            height={180}
            className="w-full h-40 sm:h-48 object-contain object-bottom transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.05]"
          />
        ) : course?.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnail}
            alt=""
            className="w-full h-40 sm:h-48 object-contain object-bottom"
          />
        ) : (
          <div className="w-24 h-24 rounded-2xl bg-[#2458CC]/10 flex items-center justify-center text-[#2458CC]">
            <Globe2 className="w-10 h-10" />
          </div>
        )}
      </div>
    </article>
  );
}
