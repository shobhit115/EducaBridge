import React from "react";
import {
  CheckCircle2,
  Clock,
  Calendar,
  BookOpen,
  Users,
  FileText,
  Award,
} from "lucide-react";
import type { CourseDTO } from "../types/course.types";
import { getLanguageVisual } from "../constants/language-visuals";

export function CourseDetails({ course }: { course: CourseDTO }) {
  const visual = getLanguageVisual(course.language, course.title);

  return (
    <div className="space-y-6">
      {/* Overview */}
      <div className={`${visual.cardBg} rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-5 overflow-clip`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-3 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`font-bold uppercase tracking-wider ${visual.accentText}`}>
                {course.language} · {course.level}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-semibold text-slate-600">
                {course.courseType}
              </span>
              {course.examType && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-semibold text-amber-800">
                    {course.examType}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#09265D] tracking-tight">
              {course.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
              {course.description}
            </p>
          </div>

          {visual.symbolSrc && (
            <div className="w-32 sm:w-40 shrink-0 self-center sm:self-end -mb-2 flex items-end justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={visual.symbolSrc}
                alt=""
                width={160}
                height={160}
                className="w-full h-36 sm:h-44 object-contain object-bottom"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3.5 rounded-2xl bg-[#F5F8FF] border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#2458CC]" /> Duration
            </p>
            <p className="text-sm font-extrabold text-[#09265D] mt-1">
              {course.courseDuration} {course.durationUnit}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F5F8FF] border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#2458CC]" /> Frequency
            </p>
            <p className="text-sm font-extrabold text-[#09265D] mt-1">
              {course.classesPerWeek} classes / week
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F5F8FF] border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#2458CC]" /> Session Length
            </p>
            <p className="text-sm font-extrabold text-[#09265D] mt-1">
              {course.classDuration} mins
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F5F8FF] border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#2458CC]" /> Base Fee
            </p>
            <p className="text-sm font-extrabold text-[#09265D] mt-1">
              ₹{course.basePrice.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {(course.prerequisites || course.targetAudience) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs sm:text-sm">
            {course.prerequisites && (
              <div>
                <p className="font-bold text-[#09265D]">Prerequisites</p>
                <p className="text-slate-600 mt-0.5">{course.prerequisites}</p>
              </div>
            )}
            {course.targetAudience && (
              <div>
                <p className="font-bold text-[#09265D]">Target Audience</p>
                <p className="text-slate-600 mt-0.5">{course.targetAudience}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Learning Outcomes */}
      {course.learningOutcomes.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-extrabold text-[#09265D]">What You Will Learn</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {course.learningOutcomes.map((outcome, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{outcome}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Syllabus */}
      {course.syllabus.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-extrabold text-[#09265D] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#2458CC]" />
            Course Syllabus
          </h2>
          <div className="space-y-3">
            {course.syllabus.map((mod, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-[#F5F8FF] border border-slate-200/80 space-y-2">
                <h3 className="text-sm font-extrabold text-[#09265D]">
                  Module {idx + 1}: {mod.title}
                </h3>
                {mod.topics.length > 0 && (
                  <ul className="list-disc list-inside text-xs sm:text-sm text-slate-600 space-y-1">
                    {mod.topics.map((topic, tIdx) => (
                      <li key={tIdx}>{topic}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Learning Materials */}
      {course.learningMaterials.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-3">
          <h2 className="text-lg font-extrabold text-[#09265D] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#2458CC]" />
            Included Learning Materials
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-700">
            {course.learningMaterials.map((mat, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2458CC]" />
                <span>{mat}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
