import React from "react";
import Link from "next/link";
import { Clock, Globe2, Users, ArrowRight } from "lucide-react";
import type { CourseDTO } from "../types/course.types";
import { getLanguageVisual } from "../constants/language-visuals";

interface CourseCardProps {
  course: CourseDTO;
  href: string;
}

export function CourseCard({ course, href }: CourseCardProps) {
  const hasOpenBatches = (course.openBatchCount ?? 0) > 0;
  const visual = getLanguageVisual(course.language, course.title);

  return (
    <article
      className={`group relative rounded-3xl border border-slate-200/80 ${visual.hoverBorder} ${visual.cardBg} p-5 sm:p-6 shadow-xs hover:shadow-xl hover:shadow-[#09265D]/[0.07] hover:-translate-y-1 transition-all duration-300 overflow-clip flex flex-col justify-between gap-4`}
    >
      {/* Upper Row: Course Info (Left) + Blended Landmark SVG (Right) */}
      <div className="flex items-stretch justify-between gap-3">
        <div className="relative z-10 flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
            <span
              className={`font-bold uppercase tracking-wider ${visual.accentText}`}
            >
              {course.language} · {course.level}
            </span>
            {course.isFeatured && (
              <span className="font-bold text-amber-700">· Featured</span>
            )}
          </div>

          <h3 className="text-lg font-black text-[#09265D] leading-snug tracking-tight line-clamp-2">
            <Link href={href} className="hover:text-[#2458CC] transition-colors">
              {course.title}
            </Link>
          </h3>

          <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {course.shortDescription}
          </p>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-1 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
              {course.courseDuration} {course.durationUnit}
            </span>
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                hasOpenBatches ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              {hasOpenBatches
                ? `${course.openBatchCount} open`
                : "No open batches"}
            </span>
          </div>
        </div>

        {/* Right-Side Blended Landmark SVG */}
        <Link
          href={href}
          aria-hidden="true"
          tabIndex={-1}
          className="relative z-0 w-24 sm:w-28 shrink-0 self-end -mr-2 -mb-1 flex items-end justify-end"
        >
          {visual.symbolSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={visual.symbolSrc}
              alt=""
              width={128}
              height={128}
              className="w-full h-28 sm:h-32 object-contain object-bottom transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.06]"
            />
          ) : course.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={course.thumbnail}
              alt=""
              className="w-full h-28 sm:h-32 object-contain object-bottom"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-[#2458CC]/10 flex items-center justify-center text-[#2458CC]">
              <Globe2 className="w-9 h-9" />
            </div>
          )}
        </Link>
      </div>

      {/* Bottom Price + CTA */}
      <footer className="relative z-10 pt-3.5 border-t border-slate-200/70 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">
            Course Fee
          </p>
          <p className="text-xl font-black text-[#09265D] tracking-tight">
            ₹{course.basePrice.toLocaleString("en-IN")}
          </p>
        </div>

        <Link
          href={href}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#09265D] ${visual.ctaHover} text-white text-xs font-bold transition-colors`}
        >
          <span>
            Explore Course
            <span className="sr-only"> — {course.title}</span>
          </span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      </footer>
    </article>
  );
}
