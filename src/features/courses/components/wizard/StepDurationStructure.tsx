"use client";

import React from "react";
import { Calendar, Clock, GraduationCap, Info, Repeat, Timer } from "lucide-react";
import type { DurationUnit } from "../../types/course.types";
import {
  DURATION_UNIT_OPTIONS,
  calculateEstimatedTotalHours,
  calculateWeeklyHours,
  formatDurationLabel,
  formatWeeklyHoursLong,
  type CourseWizardValues,
} from "../../utils/course-metrics";

interface StepDurationStructureProps {
  values: CourseWizardValues;
  errors: Record<string, string>;
  onChange: <K extends keyof CourseWizardValues>(
    field: K,
    value: CourseWizardValues[K]
  ) => void;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
}

export function StepDurationStructure({
  values,
  errors,
  onChange,
  headingRef,
}: StepDurationStructureProps) {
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

  return (
    <div className="space-y-6 eb-step-enter">
      {/* Step Header */}
      <div className="border-b border-slate-100 pb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#2458CC]">
          Step 2 of 4
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight mt-0.5 focus:outline-none"
        >
          Duration &amp; Class Structure
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Define how long the course runs and the typical weekly learning cadence. Weekly hours are calculated automatically.
        </p>
      </div>

      {/* Group 1: Course Duration */}
      <section className="rounded-2xl border border-slate-200/85 bg-slate-50/50 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#09265D]">
                Course Duration
              </h3>
              <p className="text-xs text-slate-500">
                Overall length of the educational offering from start to finish.
              </p>
            </div>
          </div>

          {durationNum > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-extrabold text-[#09265D]">
              <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
              Total: {formatDurationLabel(durationNum, values.durationUnit)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="course-duration"
              className="block text-xs font-bold text-slate-700"
            >
              Course Duration <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <input
              id="course-duration"
              name="courseDuration"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={values.courseDuration}
              onChange={(e) => onChange("courseDuration", e.target.value)}
              aria-invalid={Boolean(errors.courseDuration)}
              aria-describedby={
                errors.courseDuration ? "error-courseDuration duration-help" : "duration-help"
              }
              placeholder="e.g., 2"
              className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
                errors.courseDuration
                  ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                  : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
              }`}
            />
            <p id="duration-help" className="text-[11px] text-slate-500">
              How many {values.durationUnit} students take to complete this course.
            </p>
            {errors.courseDuration && (
              <p id="error-courseDuration" className="text-xs font-semibold text-red-600">
                {errors.courseDuration}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-durationUnit"
              className="block text-xs font-bold text-slate-700"
            >
              Duration Unit <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Duration unit">
              {DURATION_UNIT_OPTIONS.map((unit) => {
                const active = values.durationUnit === unit.value;
                return (
                  <button
                    key={unit.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange("durationUnit", unit.value as DurationUnit)}
                    className={`py-2.5 px-3 rounded-xl border-2 text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? "border-[#2458CC] bg-[#2458CC] text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {unit.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500">
              {DURATION_UNIT_OPTIONS.find((u) => u.value === values.durationUnit)?.helper}
            </p>
            {errors.durationUnit && (
              <p className="text-xs font-semibold text-red-600">{errors.durationUnit}</p>
            )}
          </div>
        </div>
      </section>

      {/* Group 2: Class Structure */}
      <section className="rounded-2xl border border-slate-200/85 bg-slate-50/50 p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center shrink-0">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#09265D]">
              Class Structure
            </h3>
            <p className="text-xs text-slate-500">
              Set how often live classes meet and how long each session lasts.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="course-classesPerWeek"
              className="block text-xs font-bold text-slate-700"
            >
              Classes Per Week <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <Repeat className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="course-classesPerWeek"
                name="classesPerWeek"
                type="number"
                min={1}
                max={14}
                step={1}
                inputMode="numeric"
                value={values.classesPerWeek}
                onChange={(e) => onChange("classesPerWeek", e.target.value)}
                aria-invalid={Boolean(errors.classesPerWeek)}
                aria-describedby={
                  errors.classesPerWeek ? "error-classesPerWeek cpw-help" : "cpw-help"
                }
                placeholder="e.g., 5"
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
                  errors.classesPerWeek
                    ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                    : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
                }`}
              />
            </div>
            <p id="cpw-help" className="text-[11px] text-slate-500">
              Number of live instructor-led sessions students attend each week.
            </p>
            {errors.classesPerWeek && (
              <p id="error-classesPerWeek" className="text-xs font-semibold text-red-600">
                {errors.classesPerWeek}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-classDuration"
              className="block text-xs font-bold text-slate-700"
            >
              Duration Per Class (minutes) <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <Timer className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="course-classDuration"
                name="classDuration"
                type="number"
                min={15}
                max={480}
                step={5}
                inputMode="numeric"
                value={values.classDuration}
                onChange={(e) => onChange("classDuration", e.target.value)}
                aria-invalid={Boolean(errors.classDuration)}
                aria-describedby={
                  errors.classDuration ? "error-classDuration cdur-help" : "cdur-help"
                }
                placeholder="e.g., 60"
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
                  errors.classDuration
                    ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                    : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
                }`}
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <p id="cdur-help" className="text-[11px] text-slate-500">
                Length of each individual live session.
              </p>
              <div className="flex gap-1 shrink-0">
                {[45, 60, 90].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onChange("classDuration", String(mins))}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                      values.classDuration === String(mins)
                        ? "bg-[#09265D] border-[#09265D] text-white"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
            {errors.classDuration && (
              <p id="error-classDuration" className="text-xs font-semibold text-red-600">
                {errors.classDuration}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Live Auto-Calculated Summary Card */}
      <div className="rounded-2xl border border-[#2458CC]/20 bg-[linear-gradient(135deg,#F6F9FF_0%,#EDF3FF_100%)] p-5">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#2458CC] mb-3">
          <GraduationCap className="w-4 h-4" />
          <span>Calculated Learning Schedule Summary</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-white/90 border border-slate-200/70 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Course duration</p>
            <p className="text-sm sm:text-base font-black text-[#09265D] mt-0.5">
              {durationNum > 0 ? formatDurationLabel(durationNum, values.durationUnit) : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-white/90 border border-slate-200/70 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Classes per week</p>
            <p className="text-sm sm:text-base font-black text-[#09265D] mt-0.5">
              {cpwNum > 0 ? cpwNum : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-white/90 border border-slate-200/70 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Duration per class</p>
            <p className="text-sm sm:text-base font-black text-[#09265D] mt-0.5">
              {cDurNum > 0 ? `${cDurNum} min` : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-[#09265D] text-white p-3">
            <p className="text-[11px] font-semibold text-blue-200">Weekly learning time</p>
            <p className="text-sm sm:text-base font-black mt-0.5">
              {weeklyHours > 0 ? formatWeeklyHoursLong(weeklyHours) : "—"}
            </p>
          </div>
        </div>

        {totalEstimatedHours && values.durationUnit !== "hours" && (
          <p className="text-xs text-slate-600 mt-3">
            Estimated total live instruction:{" "}
            <strong className="text-[#09265D]">~{totalEstimatedHours} hours</strong> across the course
            {values.durationUnit === "months" ? " (based on 4 weeks per month)" : ""}.
          </p>
        )}
      </div>

      {/* Distinction Note: Course vs Batch */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#2458CC] shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 leading-relaxed">
          <strong className="text-[#09265D]">Note on scheduling:</strong> This step defines the general course structure. Specific start dates, days of the week, class times, instructors, seat capacity, and meeting links are configured later in{" "}
          <strong className="text-[#09265D]">Batch Management</strong>.
        </p>
      </div>
    </div>
  );
}
