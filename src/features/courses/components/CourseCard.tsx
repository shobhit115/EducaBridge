import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  Clock,
  Globe2,
  Repeat,
  Star,
  Users,
} from "lucide-react";
import type { CourseDTO } from "../types/course.types";
import { getLanguageVisual } from "../constants/language-visuals";
import {
  calculateWeeklyHours,
  formatDurationLabel,
  formatPriceINR,
  formatWeeklyHours,
  isCourseAvailable,
} from "../utils/course-metrics";

interface CourseCardProps {
  course: CourseDTO;
  href?: string;
  /** When false (e.g., inside the admin preview), disables link navigation */
  isInteractive?: boolean;
  /** Optional explicit badge override for preview mode */
  previewMode?: boolean;
}

export function CourseCard({
  course,
  href = "#",
  isInteractive = true,
  previewMode = false,
}: CourseCardProps) {
  const available = isCourseAvailable(course);
  const visual = getLanguageVisual(course.language, course.title);
  const weeklyHours = calculateWeeklyHours(course.classesPerWeek, course.classDuration);
  const isExam = course.courseType === "Exam Preparation";

  const titleContent = isInteractive ? (
    <Link href={href} className="hover:text-[#2458CC] transition-colors">
      {course.title}
    </Link>
  ) : (
    <span>{course.title}</span>
  );

  const ctaLabel = available ? "Explore Course" : "View Details";

  const ctaClassName = `inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-[#09265D] ${visual.ctaHover} text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0`;

  return (
    <article
      className={`group relative rounded-3xl border border-slate-200/85 ${visual.hoverBorder} ${visual.cardBg} p-5 sm:p-6 shadow-xs hover:shadow-xl hover:shadow-[#09265D]/[0.07] hover:-translate-y-0.5 transition-all duration-300 overflow-clip flex flex-col justify-between gap-4 h-full`}
    >
      {/* Top Info + Blended Landmark SVG */}
      <div className="flex items-stretch justify-between gap-3 sm:gap-4 flex-1">
        <div className="relative z-10 flex-1 min-w-0 flex flex-col gap-2.5">
          {/* Status + Language + Level Line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] sm:text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold border ${
                available
                  ? "bg-emerald-50/90 text-emerald-700 border-emerald-200/80"
                  : "bg-amber-50/90 text-amber-800 border-amber-200/80"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  available ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {available ? "Available" : previewMode ? "Coming Soon" : "Coming Soon"}
            </span>

            <span
              className={`font-extrabold uppercase tracking-wider text-[11px] ${visual.accentText}`}
            >
              {course.language}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-semibold text-slate-600">{course.level}</span>

            {course.isFeatured && (
              <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                Featured
              </span>
            )}
          </div>

          {/* Course Title */}
          <h3 className="text-lg sm:text-xl font-black text-[#09265D] leading-snug tracking-tight line-clamp-2">
            {titleContent}
          </h3>

          {/* Course Type & Conditional Exam Badge */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/85 border border-slate-200/80 text-[11px] font-semibold text-slate-700">
              {isExam ? (
                <Award className="w-3 h-3 text-[#2458CC] shrink-0" />
              ) : (
                <BookOpen className="w-3 h-3 text-[#2458CC] shrink-0" />
              )}
              {course.courseType}
            </span>
            {isExam && course.examType && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#2458CC]/10 text-[#09265D] text-[11px] font-bold">
                {course.examType}
              </span>
            )}
          </div>

          {/* Short Description */}
          <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {course.shortDescription}
          </p>

          {/* Structured Duration & Batch Metadata */}
          <div className="mt-auto pt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
              <span>{formatDurationLabel(course.courseDuration, course.durationUnit)}</span>
            </span>

            {weeklyHours > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
                <span>
                  {course.classesPerWeek}×/wk · {formatWeeklyHours(weeklyHours)}
                </span>
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                available ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {available ? (
                <Users className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {available
                  ? `${course.openBatchCount} open batch${
                      course.openBatchCount === 1 ? "" : "es"
                    }`
                  : "No open batches yet"}
              </span>
            </span>
          </div>
        </div>

        {/* Right-Side Blended Landmark SVG */}
        {isInteractive ? (
          <Link
            href={href}
            aria-hidden="true"
            tabIndex={-1}
            className="relative z-0 w-24 sm:w-32 shrink-0 self-end -mr-2 sm:-mr-3 -mb-1 flex items-end justify-end"
          >
            {visual.symbolSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={visual.symbolSrc}
                alt=""
                width={148}
                height={148}
                className="w-full h-28 sm:h-40 object-contain object-bottom transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.06]"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[#2458CC]/10 flex items-center justify-center text-[#2458CC]">
                <Globe2 className="w-9 h-9" />
              </div>
            )}
          </Link>
        ) : (
          <div
            aria-hidden="true"
            className="relative z-0 w-24 sm:w-32 shrink-0 self-end -mr-2 sm:-mr-3 -mb-1 flex items-end justify-end"
          >
            {visual.symbolSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={visual.symbolSrc}
                alt=""
                width={148}
                height={148}
                className="w-full h-28 sm:h-40 object-contain object-bottom"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[#2458CC]/10 flex items-center justify-center text-[#2458CC]">
                <Globe2 className="w-9 h-9" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Price + Action Bar */}
      <footer className="relative z-10 pt-3.5 border-t border-slate-200/70 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide">
            Course Fee
          </p>
          <div className="flex items-baseline gap-1.5">
            <p className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight">
              {formatPriceINR(course.basePrice)}
            </p>
            {course.registrationFee ? (
              <span className="text-[11px] font-medium text-slate-500">
                +{formatPriceINR(course.registrationFee)} reg.
              </span>
            ) : null}
          </div>
        </div>

        {isInteractive ? (
          <Link href={href} className={ctaClassName}>
            <span>
              {ctaLabel}
              <span className="sr-only"> — {course.title}</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <span className={ctaClassName}>
            <span>{ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        )}
      </footer>
    </article>
  );
}
