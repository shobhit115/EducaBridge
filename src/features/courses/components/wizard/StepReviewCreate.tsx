"use client";

import React from "react";
import {
  Award,
  BookOpen,
  Calendar,
  Edit3,
  Eye,
  GraduationCap,
  IndianRupee,
  Star,
} from "lucide-react";
import type { CourseWizardStep } from "../../schemas/course.schema";
import { getLanguageVisual } from "../../constants/language-visuals";
import {
  calculateEstimatedTotalHours,
  calculateWeeklyHours,
  formatDurationLabel,
  formatPriceINR,
  formatWeeklyHoursLong,
  requiresExamName,
  type CourseWizardValues,
} from "../../utils/course-metrics";
import { CourseStatusBadge } from "../CourseStatusBadge";

interface StepReviewCreateProps {
  values: CourseWizardValues;
  mode: "create" | "edit";
  onJumpToStep: (step: CourseWizardStep) => void;
  onOpenPreview: (tab?: "detail" | "card") => void;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
}

export function StepReviewCreate({
  values,
  mode,
  onJumpToStep,
  onOpenPreview,
  headingRef,
}: StepReviewCreateProps) {
  const visual = getLanguageVisual(values.language, values.title);
  const isExam = requiresExamName(values.courseType);
  const durationNum = Number(values.courseDuration);
  const cpwNum = Number(values.classesPerWeek);
  const cDurNum = Number(values.classDuration);
  const weeklyHours = calculateWeeklyHours(cpwNum, cDurNum);
  const totalEstimatedHours = calculateEstimatedTotalHours(
    durationNum,
    values.durationUnit,
    cpwNum,
    cDurNum
  );

  const basePriceNum = Number(values.basePrice || 0);
  const regFeeNum = values.registrationFee.trim() !== "" ? Number(values.registrationFee) : 0;
  const totalFee = basePriceNum + regFeeNum;

  return (
    <div className="space-y-6 eb-step-enter">
      {/* Step Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2458CC]">
            Step 4 of 4
          </p>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight mt-0.5 focus:outline-none"
          >
            Review &amp; {mode === "create" ? "Create Course" : "Save Changes"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Review every detail below before saving. Click Edit on any section to make quick updates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenPreview("detail")}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2F6FF] hover:bg-[#E3ECFF] text-[#2458CC] border border-[#2458CC]/20 text-xs font-extrabold transition-colors cursor-pointer shrink-0"
        >
          <Eye className="w-4 h-4" />
          Preview as Student
        </button>
      </div>

      {/* Section 1: Language & Course Type */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#09265D] flex items-center gap-2">
            {isExam ? (
              <Award className="w-4 h-4 text-[#2458CC]" />
            ) : (
              <BookOpen className="w-4 h-4 text-[#2458CC]" />
            )}
            Language &amp; Course Type
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(1)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2458CC] hover:text-[#09265D] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className={`rounded-xl ${visual.cardBg} border border-slate-200/70 p-3.5 flex items-center gap-3`}>
            {visual.symbolSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={visual.symbolSrc}
                alt=""
                width={40}
                height={40}
                className="w-10 h-10 object-contain shrink-0"
              />
            )}
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Language</p>
              <p className="text-sm font-black text-[#09265D]">{values.language}</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Course Type</p>
            <p className="text-sm font-extrabold text-[#09265D] mt-0.5">{values.courseType}</p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">
              {isExam ? "Target Exam" : "Level"}
            </p>
            <p className="text-sm font-extrabold text-[#09265D] mt-0.5">
              {isExam ? values.examType || "—" : values.level || "—"}
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Basic Information */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#09265D]">Basic Information</h3>
          <button
            type="button"
            onClick={() => onJumpToStep(1)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2458CC] hover:text-[#09265D] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-xs sm:text-sm">
          <div>
            <dt className="text-[11px] font-bold uppercase text-slate-400">Title</dt>
            <dd className="font-bold text-[#09265D] mt-0.5">{values.title || "—"}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase text-slate-400">URL Slug</dt>
            <dd className="font-mono text-xs text-slate-700 mt-0.5">/courses/{values.slug || "—"}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase text-slate-400">Level</dt>
            <dd className="font-semibold text-slate-800 mt-0.5">{values.level || "—"}</dd>
          </div>
          {values.prerequisites && (
            <div>
              <dt className="text-[11px] font-bold uppercase text-slate-400">Prerequisites</dt>
              <dd className="text-slate-700 mt-0.5">{values.prerequisites}</dd>
            </div>
          )}
          {values.targetAudience && (
            <div className="md:col-span-2">
              <dt className="text-[11px] font-bold uppercase text-slate-400">Target Audience</dt>
              <dd className="text-slate-700 mt-0.5">{values.targetAudience}</dd>
            </div>
          )}
          <div className="md:col-span-2">
            <dt className="text-[11px] font-bold uppercase text-slate-400">Short Description</dt>
            <dd className="text-slate-700 mt-0.5">{values.shortDescription || "—"}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-[11px] font-bold uppercase text-slate-400">Full Description</dt>
            <dd className="text-slate-600 mt-0.5 whitespace-pre-line leading-relaxed">
              {values.description || "—"}
            </dd>
          </div>
        </dl>
      </section>

      {/* Section 3: Duration & Class Structure */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#09265D] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#2458CC]" />
            Duration &amp; Class Structure
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(2)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2458CC] hover:text-[#09265D] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Course Duration</p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {formatDurationLabel(durationNum, values.durationUnit)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Classes / Week</p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {cpwNum > 0 ? `${cpwNum} classes` : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Class Length</p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {cDurNum > 0 ? `${cDurNum} minutes` : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-[#F2F6FF] border border-[#2458CC]/20 p-3.5">
            <p className="text-[11px] font-semibold text-[#2458CC] flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5" /> Weekly Time
            </p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {formatWeeklyHoursLong(weeklyHours)}
            </p>
          </div>
        </div>
        {totalEstimatedHours && values.durationUnit !== "hours" && (
          <p className="text-xs text-slate-500">
            Estimated total live learning time: <strong className="text-[#09265D]">~{totalEstimatedHours} hours</strong>
          </p>
        )}
      </section>

      {/* Section 4: Pricing & Enrollment Details */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#09265D] flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#2458CC]" />
            Pricing &amp; Enrollment Details
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(3)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2458CC] hover:text-[#09265D] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Course Fee (INR)</p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {formatPriceINR(basePriceNum)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Registration Fee</p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {regFeeNum > 0 ? formatPriceINR(regFeeNum) : "None"}
            </p>
          </div>
          <div className="rounded-xl bg-[#09265D] text-white p-3.5">
            <p className="text-[11px] font-semibold text-blue-200">Total Payable</p>
            <p className="text-sm font-black mt-0.5">{formatPriceINR(totalFee)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 flex flex-col justify-center gap-1">
            <div className="flex items-center gap-2">
              <CourseStatusBadge status={values.status} />
            </div>
            {values.isFeatured && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" /> Featured
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Quick Preview Card CTA */}
      <div className="rounded-2xl border border-dashed border-[#2458CC]/35 bg-[#F6F9FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold text-[#09265D]">
            Want to check how this looks to students?
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            Preview both the catalogue card and full course detail page without saving to the database.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenPreview("card")}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#09265D] cursor-pointer"
          >
            Preview Card
          </button>
          <button
            type="button"
            onClick={() => onOpenPreview("detail")}
            className="px-3.5 py-2 rounded-xl bg-[#09265D] hover:bg-[#2458CC] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Preview Full Page
          </button>
        </div>
      </div>
    </div>
  );
}
