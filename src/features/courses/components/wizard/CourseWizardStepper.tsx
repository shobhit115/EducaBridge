"use client";

import React from "react";
import { Check } from "lucide-react";
import type { CourseWizardStep } from "../../schemas/course.schema";

export interface WizardStepMeta {
  id: CourseWizardStep;
  shortTitle: string;
  title: string;
  description: string;
}

export const WIZARD_STEPS: WizardStepMeta[] = [
  {
    id: 1,
    shortTitle: "Basic Info",
    title: "Basic Course Information",
    description: "Language, course type, title & overview",
  },
  {
    id: 2,
    shortTitle: "Duration",
    title: "Duration & Class Structure",
    description: "Length, weekly cadence & learning hours",
  },
  {
    id: 3,
    shortTitle: "Pricing",
    title: "Pricing & Enrollment",
    description: "Course fee, registration & visibility",
  },
  {
    id: 4,
    shortTitle: "Review",
    title: "Review & Create",
    description: "Verify details, preview & save course",
  },
];

interface CourseWizardStepperProps {
  currentStep: CourseWizardStep;
  completedSteps: Set<CourseWizardStep>;
  onStepSelect: (step: CourseWizardStep) => void;
}

export function CourseWizardStepper({
  currentStep,
  completedSteps,
  onStepSelect,
}: CourseWizardStepperProps) {
  const activeMeta = WIZARD_STEPS[currentStep - 1];
  const progressPercent = ((currentStep - 1) / (WIZARD_STEPS.length - 1)) * 100;

  return (
    <nav
      aria-label="Course creation progress"
      className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-2xs"
    >
      {/* Mobile Compact Header + Progress Bar */}
      <div className="sm:hidden space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2458CC]">
              Step {currentStep} of {WIZARD_STEPS.length}
            </p>
            <p className="text-sm font-extrabold text-[#09265D]">
              {activeMeta.title}
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500">
            {Math.round((currentStep / WIZARD_STEPS.length) * 100)}%
          </span>
        </div>

        <progress
          value={currentStep}
          max={WIZARD_STEPS.length}
          aria-label={`Step ${currentStep} of ${WIZARD_STEPS.length}`}
          className="w-full h-1.5 rounded-full overflow-hidden accent-[#2458CC]"
        />

        <ol className="flex items-center justify-between gap-1 pt-1">
          {WIZARD_STEPS.map((step) => {
            const isCurrent = step.id === currentStep;
            const isDone = completedSteps.has(step.id) && !isCurrent;
            const canClick = step.id < currentStep || completedSteps.has(step.id);

            return (
              <li key={step.id} className="flex-1 min-w-0">
                <button
                  type="button"
                  disabled={!canClick && !isCurrent}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => canClick && onStepSelect(step.id)}
                  className={`w-full text-center py-1 px-1 rounded-lg text-[11px] font-bold truncate transition-colors ${
                    isCurrent
                      ? "bg-[#F2F6FF] text-[#2458CC]"
                      : isDone
                      ? "text-emerald-700 cursor-pointer"
                      : "text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {step.shortTitle}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Desktop / Tablet Horizontal Stepper */}
      <div className="hidden sm:block relative">
        {/* Background + Active Connector Track */}
        <div
          aria-hidden="true"
          className="absolute top-5 left-[12.5%] right-[12.5%] h-0.5 bg-slate-200 rounded-full"
        >
          <div
            className="h-full bg-[#2458CC] rounded-full transition-[width] duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <ol className="relative grid grid-cols-4 gap-2">
          {WIZARD_STEPS.map((step) => {
            const isCurrent = step.id === currentStep;
            const isDone = completedSteps.has(step.id) || step.id < currentStep;
            const canClick = step.id <= currentStep || completedSteps.has((step.id - 1) as CourseWizardStep);

            return (
              <li key={step.id} className="flex justify-center">
                <button
                  type="button"
                  disabled={!canClick}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => canClick && onStepSelect(step.id)}
                  className={`group flex flex-col items-center text-center gap-2 px-2 py-1 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2458CC]/40 ${
                    canClick ? "cursor-pointer" : "cursor-not-allowed"
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black border-2 transition-all duration-200 ${
                      isCurrent
                        ? "bg-[#2458CC] border-[#2458CC] text-white shadow-sm shadow-[#2458CC]/30 ring-4 ring-[#2458CC]/15"
                        : isDone
                        ? "bg-[#09265D] border-[#09265D] text-white group-hover:bg-[#2458CC] group-hover:border-[#2458CC]"
                        : "bg-white border-slate-200 text-slate-400"
                    }`}
                  >
                    {isDone && !isCurrent ? (
                      <Check className="w-4 h-4 stroke-[3]" />
                    ) : (
                      step.id
                    )}
                  </span>

                  <div className="space-y-0.5 max-w-[160px]">
                    <p
                      className={`text-xs font-extrabold transition-colors ${
                        isCurrent
                          ? "text-[#09265D]"
                          : isDone
                          ? "text-slate-700 group-hover:text-[#2458CC]"
                          : "text-slate-400"
                      }`}
                    >
                      {step.shortTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 hidden lg:block leading-snug">
                      {step.description}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
