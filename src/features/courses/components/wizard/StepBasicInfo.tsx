"use client";

import React from "react";
import { Award, BookOpen, Check, Info } from "lucide-react";
import { getLanguageVisual } from "../../constants/language-visuals";
import {
  COURSE_LANGUAGES,
  COURSE_TYPE_OPTIONS,
  LEVEL_SUGGESTIONS,
  requiresExamName,
  type CourseWizardValues,
} from "../../utils/course-metrics";
import { slugifyCourseTitle } from "../../schemas/course.schema";

interface StepBasicInfoProps {
  values: CourseWizardValues;
  errors: Record<string, string>;
  onChange: <K extends keyof CourseWizardValues>(
    field: K,
    value: CourseWizardValues[K]
  ) => void;
  onTitleChange: (title: string) => void;
  onSlugChange: (slug: string) => void;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
}

export function StepBasicInfo({
  values,
  errors,
  onChange,
  onTitleChange,
  onSlugChange,
  headingRef,
}: StepBasicInfoProps) {
  const showExamField = requiresExamName(values.courseType);

  return (
    <div className="space-y-6 eb-step-enter">
      {/* Step Header */}
      <div className="border-b border-slate-100 pb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#2458CC]">
          Step 1 of 4
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight mt-0.5 focus:outline-none"
        >
          Basic Course Information
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Choose the language and course type, then write a clear title and description that students will see across EducaBridge Academy.
        </p>
      </div>

      {/* 1. Language Selection Cards */}
      <fieldset className="space-y-3" aria-describedby={errors.language ? "error-language" : undefined}>
        <div className="flex items-baseline justify-between gap-2">
          <legend className="text-sm font-extrabold text-[#09265D]">
            Course Language <span className="text-red-500" aria-hidden="true">*</span>
          </legend>
          <span className="text-xs text-slate-500">Select one</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {COURSE_LANGUAGES.map((lang) => {
            const visual = getLanguageVisual(lang.value);
            const isSelected = values.language === lang.value;
            const inputId = `lang-choice-${lang.value.toLowerCase()}`;

            return (
              <label
                key={lang.value}
                htmlFor={inputId}
                className={`group relative flex flex-col justify-between rounded-2xl border-2 p-4 min-h-[156px] cursor-pointer overflow-clip transition-all duration-200 select-none ${
                  isSelected
                    ? `border-[#2458CC] ${visual.cardBg} shadow-md shadow-[#2458CC]/10`
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                } has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#2458CC]/40 has-[:focus-visible]:ring-offset-2`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name="language"
                  value={lang.value}
                  checked={isSelected}
                  onChange={() => onChange("language", lang.value)}
                  className="sr-only"
                />

                {/* Top Row: Code + Selection Check */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isSelected
                        ? "bg-[#2458CC] text-white"
                        : `${visual.accentBg} ${visual.accentText}`
                    }`}
                  >
                    {visual.code}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-full flex items-center justify-center border-2 transition-colors ${
                      isSelected
                        ? "bg-[#2458CC] border-[#2458CC] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                </div>

                {/* Content + Existing SVG Symbol */}
                <div className="relative z-10 flex items-end justify-between gap-2 mt-3">
                  <div className="space-y-0.5 min-w-0">
                    <span className="block text-base font-black text-[#09265D] tracking-tight">
                      {lang.label}
                    </span>
                    <span className="block text-[11px] text-slate-500 leading-snug">
                      {lang.subtitle}
                    </span>
                  </div>

                  {visual.symbolSrc && (
                    <div
                      aria-hidden="true"
                      className="w-16 h-16 sm:w-[72px] sm:h-[72px] shrink-0 -mr-2 -mb-2 flex items-end justify-end"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={visual.symbolSrc}
                        alt=""
                        width={72}
                        height={72}
                        className={`w-full h-full object-contain object-bottom transition-transform duration-300 ${
                          isSelected ? "scale-105" : "opacity-85 group-hover:opacity-100 group-hover:scale-105"
                        }`}
                      />
                    </div>
                  )}
                </div>
              </label>
            );
          })}
        </div>

        {errors.language && (
          <p id="error-language" className="text-xs font-semibold text-red-600">
            {errors.language}
          </p>
        )}
      </fieldset>

      {/* 2. Course Type Selection Cards */}
      <fieldset className="space-y-3" aria-describedby={errors.courseType ? "error-courseType" : undefined}>
        <div className="flex items-baseline justify-between gap-2">
          <legend className="text-sm font-extrabold text-[#09265D]">
            Course Type <span className="text-red-500" aria-hidden="true">*</span>
          </legend>
          <span className="text-xs text-slate-500">Determines exam preparation options</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {COURSE_TYPE_OPTIONS.map((opt) => {
            const isSelected = values.courseType === opt.value;
            const inputId = `type-choice-${opt.requiresExamName ? "exam" : "general"}`;
            const Icon = opt.requiresExamName ? Award : BookOpen;

            return (
              <label
                key={opt.value}
                htmlFor={inputId}
                className={`group relative flex items-start gap-4 rounded-2xl border-2 p-4 sm:p-5 cursor-pointer transition-all duration-200 select-none ${
                  isSelected
                    ? "border-[#2458CC] bg-[#F2F6FF] shadow-md shadow-[#2458CC]/10"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                } has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#2458CC]/40 has-[:focus-visible]:ring-offset-2`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name="courseType"
                  value={opt.value}
                  checked={isSelected}
                  onChange={() => onChange("courseType", opt.value)}
                  className="sr-only"
                />

                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? "bg-[#2458CC] text-white"
                      : "bg-[#F2F6FF] text-[#2458CC] group-hover:bg-[#E4EDFF]"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm sm:text-base font-extrabold text-[#09265D] leading-snug">
                      {opt.title}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-full flex items-center justify-center border-2 shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? "bg-[#2458CC] border-[#2458CC] text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {opt.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        {errors.courseType && (
          <p id="error-courseType" className="text-xs font-semibold text-red-600">
            {errors.courseType}
          </p>
        )}
      </fieldset>

      {/* Conditional Exam Name Field */}
      {showExamField && (
        <div className="eb-step-enter rounded-2xl border border-[#2458CC]/25 bg-[#F2F6FF]/70 p-4 sm:p-5 space-y-2">
          <label
            htmlFor="course-examType"
            className="block text-sm font-extrabold text-[#09265D]"
          >
            Which exam is this course preparing students for?{" "}
            <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            id="course-examType"
            name="examType"
            type="text"
            value={values.examType}
            onChange={(e) => onChange("examType", e.target.value)}
            aria-invalid={Boolean(errors.examType)}
            aria-describedby={
              errors.examType ? "error-examType examType-help" : "examType-help"
            }
            placeholder="e.g., DELF B1, IELTS Academic, Goethe-Zertifikat A2, DELE B1"
            enterKeyHint="next"
            className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
              errors.examType
                ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
            }`}
          />
          <p id="examType-help" className="text-xs text-slate-600 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
            Shown as a badge on course cards and course detail pages.
          </p>
          {errors.examType && (
            <p id="error-examType" className="text-xs font-semibold text-red-600">
              {errors.examType}
            </p>
          )}
        </div>
      )}

      {/* 3. Title, Slug & Level */}
      <div className="space-y-4 pt-2 border-t border-slate-100">
        <h3 className="text-sm font-extrabold text-[#09265D]">Course Identity</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="course-title"
              className="block text-xs font-bold text-slate-700"
            >
              Course Title <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <input
              id="course-title"
              name="title"
              type="text"
              value={values.title}
              onChange={(e) => onTitleChange(e.target.value)}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "error-title" : undefined}
              placeholder="e.g., French DELF B1 Intensive Preparation"
              enterKeyHint="next"
              className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
                errors.title
                  ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                  : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
              }`}
            />
            {errors.title && (
              <p id="error-title" className="text-xs font-semibold text-red-600">
                {errors.title}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-slug"
              className="block text-xs font-bold text-slate-700"
            >
              URL Slug <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <input
              id="course-slug"
              name="slug"
              type="text"
              value={values.slug}
              onChange={(e) => onSlugChange(slugifyCourseTitle(e.target.value))}
              aria-invalid={Boolean(errors.slug)}
              aria-describedby={errors.slug ? "error-slug slug-help" : "slug-help"}
              placeholder="french-delf-b1-intensive"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className={`w-full px-4 py-2.5 rounded-xl border text-sm font-mono text-slate-700 focus:outline-none focus:ring-2 transition-shadow ${
                errors.slug
                  ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                  : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
              }`}
            />
            <p id="slug-help" className="text-[11px] text-slate-500">
              Page link: <span className="font-mono">/courses/{values.slug || "your-course"}</span>
            </p>
            {errors.slug && (
              <p id="error-slug" className="text-xs font-semibold text-red-600">
                {errors.slug}
              </p>
            )}
          </div>
        </div>

        {/* Course Level */}
        <div className="space-y-2">
          <label
            htmlFor="course-level"
            className="block text-xs font-bold text-slate-700"
          >
            Course Level <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            id="course-level"
            name="level"
            type="text"
            value={values.level}
            onChange={(e) => onChange("level", e.target.value)}
            aria-invalid={Boolean(errors.level)}
            aria-describedby={errors.level ? "error-level" : undefined}
            placeholder="e.g., Beginner, B1, IELTS Band 7+"
            className={`w-full md:max-w-sm px-4 py-2.5 rounded-xl border text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
              errors.level
                ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
            }`}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick level suggestions">
            {LEVEL_SUGGESTIONS.map((lvl) => {
              const active = values.level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChange("level", lvl)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#09265D] border-[#09265D] text-white"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-[#09265D]"
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
          {errors.level && (
            <p id="error-level" className="text-xs font-semibold text-red-600">
              {errors.level}
            </p>
          )}
        </div>
      </div>

      {/* 4. Descriptions & Optional Audience Info */}
      <div className="space-y-4 pt-2 border-t border-slate-100">
        <h3 className="text-sm font-extrabold text-[#09265D]">Descriptions & Audience</h3>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="course-shortDescription"
              className="block text-xs font-bold text-slate-700"
            >
              Short Description <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <span className="text-[11px] text-slate-400">
              {values.shortDescription.trim().length} chars (min 10)
            </span>
          </div>
          <input
            id="course-shortDescription"
            name="shortDescription"
            type="text"
            value={values.shortDescription}
            onChange={(e) => onChange("shortDescription", e.target.value)}
            aria-invalid={Boolean(errors.shortDescription)}
            aria-describedby={
              errors.shortDescription
                ? "error-shortDescription shortDescription-help"
                : "shortDescription-help"
            }
            placeholder="Concise 1–2 line summary displayed on course cards"
            className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
              errors.shortDescription
                ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
            }`}
          />
          <p id="shortDescription-help" className="text-[11px] text-slate-500">
            Keep it punchy so it fits neatly on catalogue cards and mobile screens.
          </p>
          {errors.shortDescription && (
            <p id="error-shortDescription" className="text-xs font-semibold text-red-600">
              {errors.shortDescription}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="course-description"
              className="block text-xs font-bold text-slate-700"
            >
              Full Description <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <span className="text-[11px] text-slate-400">
              {values.description.trim().length} chars (min 20)
            </span>
          </div>
          <textarea
            id="course-description"
            name="description"
            rows={4}
            value={values.description}
            onChange={(e) => onChange("description", e.target.value)}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "error-description" : undefined}
            placeholder="Explain what the course covers, live teaching approach, speaking practice, and expected outcomes..."
            className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
              errors.description
                ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
            }`}
          />
          {errors.description && (
            <p id="error-description" className="text-xs font-semibold text-red-600">
              {errors.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="course-prerequisites"
              className="block text-xs font-bold text-slate-700"
            >
              Prerequisites <span className="text-slate-400 font-medium">(Optional)</span>
            </label>
            <input
              id="course-prerequisites"
              name="prerequisites"
              type="text"
              value={values.prerequisites}
              onChange={(e) => onChange("prerequisites", e.target.value)}
              placeholder="e.g., No prior knowledge required / A2 completed"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-targetAudience"
              className="block text-xs font-bold text-slate-700"
            >
              Target Audience <span className="text-slate-400 font-medium">(Optional)</span>
            </label>
            <input
              id="course-targetAudience"
              name="targetAudience"
              type="text"
              value={values.targetAudience}
              onChange={(e) => onChange("targetAudience", e.target.value)}
              placeholder="e.g., University applicants, working professionals"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
