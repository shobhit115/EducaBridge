"use client";

import React from "react";
import { IndianRupee, Info, Star, CheckCircle2, CalendarClock } from "lucide-react";
import { formatPriceINR, type CourseWizardValues } from "../../utils/course-metrics";

interface StepPricingEnrollmentProps {
  values: CourseWizardValues;
  errors: Record<string, string>;
  onChange: <K extends keyof CourseWizardValues>(
    field: K,
    value: CourseWizardValues[K]
  ) => void;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
}

export function StepPricingEnrollment({
  values,
  errors,
  onChange,
  headingRef,
}: StepPricingEnrollmentProps) {
  const basePriceNum =
    values.basePrice.trim() !== "" && Number.isFinite(Number(values.basePrice))
      ? Number(values.basePrice)
      : 0;
  const regFeeNum =
    values.registrationFee.trim() !== "" && Number.isFinite(Number(values.registrationFee))
      ? Number(values.registrationFee)
      : 0;
  const totalFee = basePriceNum + regFeeNum;

  return (
    <div className="space-y-6 eb-step-enter">
      {/* Step Header */}
      <div className="border-b border-slate-100 pb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#2458CC]">
          Step 3 of 4
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight mt-0.5 focus:outline-none"
        >
          Pricing &amp; Enrollment Details
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Set the approved course fee in INR and choose how this course appears in Explore Courses.
        </p>
      </div>

      {/* Group 1: Fees & Currency */}
      <section className="rounded-2xl border border-slate-200/85 bg-slate-50/50 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#09265D]">
                Course Fees
              </h3>
              <p className="text-xs text-slate-500">
                All course pricing is stored and billed in Indian Rupees (INR).
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-extrabold text-[#09265D]">
            Currency: INR (₹)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="course-basePrice"
              className="block text-xs font-bold text-slate-700"
            >
              Approved Course Fee (INR) <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500 pointer-events-none">
                ₹
              </span>
              <input
                id="course-basePrice"
                name="basePrice"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={values.basePrice}
                onChange={(e) => onChange("basePrice", e.target.value)}
                aria-invalid={Boolean(errors.basePrice)}
                aria-describedby={
                  errors.basePrice ? "error-basePrice basePrice-help" : "basePrice-help"
                }
                placeholder="e.g., 12000"
                className={`w-full pl-8 pr-4 py-2.5 rounded-xl border bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
                  errors.basePrice
                    ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                    : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
                }`}
              />
            </div>
            <p id="basePrice-help" className="text-[11px] text-slate-500">
              Default tuition fee shown on course cards and used unless a batch overrides it.
            </p>
            {errors.basePrice && (
              <p id="error-basePrice" className="text-xs font-semibold text-red-600">
                {errors.basePrice}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-registrationFee"
              className="block text-xs font-bold text-slate-700"
            >
              Registration Fee (INR) <span className="text-slate-400 font-medium">(Optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500 pointer-events-none">
                ₹
              </span>
              <input
                id="course-registrationFee"
                name="registrationFee"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={values.registrationFee}
                onChange={(e) => onChange("registrationFee", e.target.value)}
                aria-invalid={Boolean(errors.registrationFee)}
                aria-describedby={
                  errors.registrationFee
                    ? "error-registrationFee regFee-help"
                    : "regFee-help"
                }
                placeholder="e.g., 500 (leave blank for none)"
                className={`w-full pl-8 pr-4 py-2.5 rounded-xl border bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 transition-shadow ${
                  errors.registrationFee
                    ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                    : "border-slate-200 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
                }`}
              />
            </div>
            <p id="regFee-help" className="text-[11px] text-slate-500">
              One-time registration fee added to the course fee during checkout.
            </p>
            {errors.registrationFee && (
              <p id="error-registrationFee" className="text-xs font-semibold text-red-600">
                {errors.registrationFee}
              </p>
            )}
          </div>
        </div>

        {/* Live Fee Breakdown */}
        <div className="rounded-xl bg-white border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
            <span>
              Tuition: <strong className="text-[#09265D]">{formatPriceINR(basePriceNum)}</strong>
            </span>
            <span>
              Registration:{" "}
              <strong className="text-[#09265D]">
                {regFeeNum > 0 ? formatPriceINR(regFeeNum) : "None"}
              </strong>
            </span>
          </div>
          <div className="flex items-baseline gap-2 sm:border-l sm:border-slate-200 sm:pl-5">
            <span className="text-[11px] font-bold uppercase text-slate-500">
              Total Student Fee
            </span>
            <span className="text-xl font-black text-[#09265D] tracking-tight">
              {formatPriceINR(totalFee)}
            </span>
          </div>
        </div>
      </section>

      {/* Group 2: Visibility & Enrollment Behavior */}
      <section className="rounded-2xl border border-slate-200/85 bg-slate-50/50 p-5 space-y-4">
        <h3 className="text-sm sm:text-base font-extrabold text-[#09265D]">
          Visibility &amp; Enrollment Settings
        </h3>

        <label
          htmlFor="course-isFeatured"
          className={`flex items-start gap-3.5 rounded-2xl border-2 p-4 cursor-pointer transition-all select-none ${
            values.isFeatured
              ? "border-[#2458CC] bg-[#F2F6FF]"
              : "border-slate-200 bg-white hover:border-slate-300"
          } has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#2458CC]/40`}
        >
          <input
            id="course-isFeatured"
            name="isFeatured"
            type="checkbox"
            checked={values.isFeatured}
            onChange={(e) => onChange("isFeatured", e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded accent-[#2458CC] shrink-0"
          />
          <div className="flex-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#09265D]">
              <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
              Feature this course in Explore Courses
            </span>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Featured courses appear at the top of the student and public course catalogue with a subtle featured label.
            </p>
          </div>
        </label>

        {/* Clear Status Explanation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 flex items-start gap-2.5">
            <CalendarClock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#09265D]">Coming Soon State</p>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Draft courses, or published courses without an open batch, automatically show as <strong>Coming Soon</strong> to students.
              </p>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#09265D]">Enrollment Opens via Batches</p>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Once saved, add an open batch with available seats so students can select a batch and enroll.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
          <Info className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
          <span>
            Current saved status:{" "}
            <strong className="uppercase text-[#09265D]">{values.status}</strong> (choose Save as Draft or Publish in the final step).
          </span>
        </div>
      </section>
    </div>
  );
}
