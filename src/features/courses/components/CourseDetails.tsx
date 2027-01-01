import React from "react";
import {
  CheckCircle2,
  Clock,
  Calendar,
  BookOpen,
  FileText,
  Award,
  Timer,
  Users,
  GraduationCap,
} from "lucide-react";
import type { CourseDTO } from "../types/course.types";
import { getLanguageVisual } from "../constants/language-visuals";
import {
  calculateEstimatedTotalHours,
  calculateWeeklyHours,
  formatDurationLabel,
  formatWeeklyHours,
} from "../utils/course-metrics";

export function CourseDetails({ course }: { course: CourseDTO }) {
  const visual = getLanguageVisual(course.language, course.title);
  const weeklyHours = calculateWeeklyHours(course.classesPerWeek, course.classDuration);
  const totalEstimatedHours = calculateEstimatedTotalHours(
    course.courseDuration,
    course.durationUnit,
    course.classesPerWeek,
    course.classDuration
  );
  const isExam = course.courseType === "Exam Preparation";

  return (
    <div className="space-y-6">
      {/* Overview Hero Card */}
      <section
        className={`${visual.cardBg} rounded-3xl border border-slate-200/85 p-6 sm:p-8 shadow-xs space-y-6 overflow-clip`}
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3.5 flex-1 min-w-0">
            {/* Classification Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full bg-white/90 border border-slate-200/80 font-extrabold uppercase tracking-wider text-[11px] ${visual.accentText}`}
              >
                {course.language} · {course.level}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-slate-200/80 font-semibold text-slate-700">
                {isExam ? (
                  <Award className="w-3.5 h-3.5 text-[#2458CC]" />
                ) : (
                  <BookOpen className="w-3.5 h-3.5 text-[#2458CC]" />
                )}
                {course.courseType}
              </span>
              {isExam && course.examType && (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#09265D] text-white font-bold">
                  Prep: {course.examType}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-black text-[#09265D] tracking-tight leading-tight">
                {course.title}
              </h1>
              {course.shortDescription && (
                <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
                  {course.shortDescription}
                </p>
              )}
            </div>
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

        {/* Structured Course Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-white/90 border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#2458CC]" /> Duration
            </p>
            <p className="text-sm sm:text-base font-black text-[#09265D] mt-1">
              {formatDurationLabel(course.courseDuration, course.durationUnit)}
            </p>
            {totalEstimatedHours && course.durationUnit !== "hours" && (
              <p className="text-[11px] text-slate-500 mt-0.5">
                ~{totalEstimatedHours} hrs total
              </p>
            )}
          </div>

          <div className="p-3.5 rounded-2xl bg-white/90 border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#2458CC]" /> Classes / Week
            </p>
            <p className="text-sm sm:text-base font-black text-[#09265D] mt-1">
              {course.classesPerWeek > 0 ? `${course.classesPerWeek} live classes` : "—"}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/90 border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-[#2458CC]" /> Class Length
            </p>
            <p className="text-sm sm:text-base font-black text-[#09265D] mt-1">
              {course.classDuration > 0 ? `${course.classDuration} mins` : "—"}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/90 border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#2458CC]" /> Weekly Time
            </p>
            <p className="text-sm sm:text-base font-black text-[#09265D] mt-1">
              {formatWeeklyHours(weeklyHours)}
            </p>
          </div>
        </div>
      </section>

      {/* Full Description + Audience */}
      <section className="bg-white rounded-3xl border border-slate-200/85 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="space-y-2.5">
          <h2 className="text-lg font-extrabold text-[#09265D]">About This Course</h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
            {course.description}
          </p>
        </div>

        {(course.prerequisites || course.targetAudience) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            {course.prerequisites && (
              <div className="p-4 rounded-2xl bg-[#F5F8FF] border border-slate-200/70 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#2458CC] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Prerequisites
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {course.prerequisites}
                </p>
              </div>
            )}
            {course.targetAudience && (
              <div className="p-4 rounded-2xl bg-[#F5F8FF] border border-slate-200/70 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#2458CC] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Who Should Join
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {course.targetAudience}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Legacy Optional Sections (Rendered only if existing course records contain them) */}
      {course.learningOutcomes.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200/85 p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-extrabold text-[#09265D]">What You Will Learn</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {course.learningOutcomes.map((outcome, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{outcome}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {course.syllabus.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200/85 p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-extrabold text-[#09265D] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#2458CC]" />
            Course Syllabus
          </h2>
          <div className="space-y-3">
            {course.syllabus.map((mod, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-[#F5F8FF] border border-slate-200/80 space-y-2"
              >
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
        </section>
      )}

      {course.learningMaterials.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200/85 p-6 sm:p-8 shadow-xs space-y-3">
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
        </section>
      )}
    </div>
  );
}
