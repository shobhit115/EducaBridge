import React from "react";
import Link from "next/link";
import { Clock, Globe2, Award, Users, ArrowRight } from "lucide-react";
import type { CourseDTO } from "../types/course.types";

interface CourseCardProps {
  course: CourseDTO;
  href: string;
}

export function CourseCard({ course, href }: CourseCardProps) {
  const hasOpenBatches = (course.openBatchCount ?? 0) > 0;

  return (
    <div className="group bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-lg hover:border-[#2458CC]/30 transition-all flex flex-col">
      <div className="relative h-44 bg-gradient-to-br from-[#09265D] via-[#1946a8] to-[#2458CC] overflow-hidden">
        {course.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/90 p-6 text-center">
            <Globe2 className="w-10 h-10 mb-2 text-blue-200" />
            <span className="text-xs font-bold uppercase tracking-widest text-blue-100">
              {course.language}
            </span>
          </div>
        )}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#09265D] text-[11px] font-bold shadow-xs">
            {course.language}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#09265D]/85 text-white text-[11px] font-bold backdrop-blur-xs">
            {course.level}
          </span>
        </div>
        {course.isFeatured && (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-400 text-[#09265D] text-[10px] font-black uppercase tracking-wider">
            Featured
          </span>
        )}
      </div>

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#2458CC] uppercase tracking-wider">
            <Award className="w-3.5 h-3.5" />
            <span>{course.courseType}</span>
            {course.examType && <span>• {course.examType}</span>}
          </div>
          <h3 className="text-lg font-extrabold text-[#09265D] leading-snug line-clamp-2">
            {course.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {course.shortDescription}
          </p>
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
              {course.courseDuration} {course.durationUnit}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-bold ${
                hasOpenBatches ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              {hasOpenBatches
                ? `${course.openBatchCount} open batch${course.openBatchCount === 1 ? "" : "es"}`
                : "No open batches"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-slate-400 font-semibold uppercase">Course Fee</p>
              <p className="text-lg font-black text-[#09265D]">
                ₹{course.basePrice.toLocaleString("en-IN")}
              </p>
            </div>
            <Link
              href={href}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold transition-colors shadow-xs"
            >
              <span>View Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
