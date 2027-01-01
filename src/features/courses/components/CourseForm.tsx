"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  Loader2,
  Save,
  Send,
} from "lucide-react";
import { toast } from "@/lib/toast";
import type { CourseDTO, CourseStatus } from "../types/course.types";
import {
  slugifyCourseTitle,
  validateCourseStep,
  type CourseWizardStep,
} from "../schemas/course.schema";
import {
  buildPreviewCourseDTO,
  requiresExamName,
  type CourseWizardValues,
} from "../utils/course-metrics";
import { CourseWizardStepper } from "./wizard/CourseWizardStepper";
import { StepBasicInfo } from "./wizard/StepBasicInfo";
import { StepDurationStructure } from "./wizard/StepDurationStructure";
import { StepPricingEnrollment } from "./wizard/StepPricingEnrollment";
import { StepReviewCreate } from "./wizard/StepReviewCreate";
import { CoursePreviewModal } from "./CoursePreviewModal";

interface CourseFormProps {
  mode: "create" | "edit";
  initialCourse?: CourseDTO;
}

const FIELD_ID_MAP: Record<string, string> = {
  language: "lang-choice-french",
  courseType: "type-choice-general",
  examType: "course-examType",
  title: "course-title",
  slug: "course-slug",
  level: "course-level",
  shortDescription: "course-shortDescription",
  description: "course-description",
  courseDuration: "course-duration",
  classesPerWeek: "course-classesPerWeek",
  classDuration: "course-classDuration",
  basePrice: "course-basePrice",
  registrationFee: "course-registrationFee",
};

const STEP_FIELD_KEYS: Record<CourseWizardStep, string[]> = {
  1: [
    "language",
    "courseType",
    "examType",
    "title",
    "slug",
    "level",
    "shortDescription",
    "description",
  ],
  2: ["courseDuration", "durationUnit", "classesPerWeek", "classDuration"],
  3: ["basePrice", "registrationFee"],
  4: [],
};

export function CourseForm({ mode, initialCourse }: CourseFormProps) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  const [currentStep, setCurrentStep] = useState<CourseWizardStep>(1);
  const [completedSteps, setCompletedSteps] = useState<Set<CourseWizardStep>>(
    () => (mode === "edit" ? new Set<CourseWizardStep>([1, 2, 3]) : new Set())
  );

  const [slugTouched, setSlugTouched] = useState(Boolean(initialCourse?.slug));
  const [values, setValues] = useState<CourseWizardValues>({
    title: initialCourse?.title ?? "",
    slug: initialCourse?.slug ?? "",
    shortDescription: initialCourse?.shortDescription ?? "",
    description: initialCourse?.description ?? "",
    language: initialCourse?.language ?? "French",
    courseType: initialCourse?.courseType ?? "General Language Learning",
    level: initialCourse?.level ?? "Beginner",
    examType: initialCourse?.examType ?? "",
    prerequisites: initialCourse?.prerequisites ?? "",
    targetAudience: initialCourse?.targetAudience ?? "",
    courseDuration: initialCourse?.courseDuration ? String(initialCourse.courseDuration) : "",
    durationUnit: initialCourse?.durationUnit ?? "months",
    classesPerWeek: initialCourse?.classesPerWeek ? String(initialCourse.classesPerWeek) : "",
    classDuration: initialCourse?.classDuration ? String(initialCourse.classDuration) : "60",
    basePrice:
      initialCourse?.basePrice !== undefined ? String(initialCourse.basePrice) : "",
    registrationFee:
      initialCourse?.registrationFee !== undefined
        ? String(initialCourse.registrationFee)
        : "",
    isFeatured: initialCourse?.isFeatured ?? false,
    status: initialCourse?.status ?? "draft",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savingTarget, setSavingTarget] = useState<CourseStatus | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<"detail" | "card">("detail");
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const previewCourse = useMemo(
    () => buildPreviewCourseDTO(values, initialCourse),
    [values, initialCourse]
  );

  const focusStepHeading = () => {
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: false });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  };

  const focusFirstError = (stepErrors: Record<string, string>) => {
    const firstKey = Object.keys(stepErrors)[0];
    if (!firstKey) return;
    const targetId = FIELD_ID_MAP[firstKey];
    if (!targetId) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const handleFieldChange = <K extends keyof CourseWizardValues>(
    field: K,
    value: CourseWizardValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setSubmitError(null);
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    // Also clear examType error when switching away from Exam Preparation
    if (field === "courseType" && !requiresExamName(String(value))) {
      setErrors((prev) => {
        if (!prev.examType) return prev;
        const next = { ...prev };
        delete next.examType;
        return next;
      });
    }
  };

  const handleTitleChange = (title: string) => {
    setValues((prev) => ({
      ...prev,
      title,
      slug: slugTouched ? prev.slug : slugifyCourseTitle(title),
    }));
    setSubmitError(null);
    setErrors((prev) => {
      if (!prev.title && !prev.slug) return prev;
      const next = { ...prev };
      delete next.title;
      if (!slugTouched) delete next.slug;
      return next;
    });
  };

  const handleSlugChange = (slug: string) => {
    setSlugTouched(true);
    handleFieldChange("slug", slug);
  };

  const goToStep = (targetStep: CourseWizardStep) => {
    if (targetStep === currentStep) return;

    // Moving backwards is always allowed without losing data
    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      setSubmitError(null);
      focusStepHeading();
      return;
    }

    // Moving forward validates each step up to the target step
    for (let s = currentStep; s < targetStep; s += 1) {
      const stepNum = s as CourseWizardStep;
      const stepErrors = validateCourseStep(stepNum, values);
      if (Object.keys(stepErrors).length > 0) {
        setCurrentStep(stepNum);
        setErrors(stepErrors);
        const count = Object.keys(stepErrors).length;
        setLiveAnnouncement(
          `${count} ${count === 1 ? "field needs" : "fields need"} attention before continuing.`
        );
        focusFirstError(stepErrors);
        return;
      }
      setCompletedSteps((prev) => new Set(prev).add(stepNum));
    }

    setErrors({});
    setSubmitError(null);
    setCurrentStep(targetStep);
    focusStepHeading();
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 4) {
      goToStep((currentStep + 1) as CourseWizardStep);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      goToStep((currentStep - 1) as CourseWizardStep);
    }
  };

  const openPreview = (tab: "detail" | "card" = "detail") => {
    setPreviewTab(tab);
    setPreviewOpen(true);
  };

  const submitCourse = async (targetStatus: CourseStatus) => {
    // Re-validate steps 1–3 before saving
    for (const s of [1, 2, 3] as CourseWizardStep[]) {
      const stepErrors = validateCourseStep(s, values);
      if (Object.keys(stepErrors).length > 0) {
        setCurrentStep(s);
        setErrors(stepErrors);
        setSubmitError(
          `Please fix the highlighted ${
            Object.keys(stepErrors).length === 1 ? "field" : "fields"
          } in Step ${s} before saving.`
        );
        focusFirstError(stepErrors);
        return;
      }
    }

    setSaving(true);
    setSavingTarget(targetStatus);
    setSubmitError(null);

    try {
      // Simplified payload: intentionally omits learningOutcomes, syllabus,
      // learningMaterials, and thumbnail so legacy DB values stay intact on edit.
      const payload = {
        title: values.title.trim(),
        slug: values.slug.trim() || slugifyCourseTitle(values.title),
        shortDescription: values.shortDescription.trim(),
        description: values.description.trim(),
        language: values.language,
        courseType: values.courseType,
        level: values.level.trim(),
        examType: requiresExamName(values.courseType)
          ? values.examType.trim()
          : undefined,
        prerequisites: values.prerequisites.trim() || undefined,
        targetAudience: values.targetAudience.trim() || undefined,
        courseDuration: Number(values.courseDuration),
        durationUnit: values.durationUnit,
        classesPerWeek: Number(values.classesPerWeek),
        classDuration: Number(values.classDuration),
        basePrice: Number(values.basePrice),
        currency: "INR" as const,
        registrationFee:
          values.registrationFee.trim() !== ""
            ? Number(values.registrationFee)
            : undefined,
        isFeatured: values.isFeatured,
        status: targetStatus,
      };

      const url =
        mode === "create"
          ? "/api/admin/courses"
          : `/api/admin/courses/${initialCourse!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        const message = data.error || "Failed to save course.";
        setSubmitError(message);
        toast.error(message);
        setSaving(false);
        setSavingTarget(null);
        return;
      }

      setValues((prev) => ({ ...prev, status: targetStatus }));
      toast.success(
        mode === "create"
          ? targetStatus === "published"
            ? "Course created and published!"
            : "Course created as draft."
          : targetStatus === "published"
          ? "Course updated and published!"
          : "Course changes saved."
      );

      if (mode === "create" && data.course?.id) {
        router.push(`/admin/courses/${data.course.id}`);
        router.refresh();
      } else {
        setSaving(false);
        setSavingTarget(null);
        router.refresh();
      }
    } catch {
      const message = "Network error while saving course. Please try again.";
      setSubmitError(message);
      toast.error(message);
      setSaving(false);
      setSavingTarget(null);
    }
  };

  const currentStepErrorCount = STEP_FIELD_KEYS[currentStep].filter(
    (k) => Boolean(errors[k])
  ).length;

  return (
    <div className="space-y-5">
      {/* Live region for polite validation announcements */}
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {/* Stepper Header */}
      <CourseWizardStepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        onStepSelect={goToStep}
      />

      {/* Main Wizard Card */}
      <form
        onSubmit={handleContinue}
        noValidate
        aria-label={mode === "create" ? "Create new course" : "Edit course"}
        className="bg-white rounded-3xl border border-slate-200/85 p-5 sm:p-7 lg:p-8 shadow-xs space-y-6"
      >
        {/* Step Validation Alert Banner */}
        {currentStepErrorCount > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>
              Please review the{" "}
              <strong>
                {currentStepErrorCount}{" "}
                {currentStepErrorCount === 1 ? "field" : "fields"}
              </strong>{" "}
              highlighted below before continuing.
            </span>
          </div>
        )}

        {/* API / Save Error Banner */}
        {submitError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Active Step Content (inactive steps unmounted from DOM & Tab order) */}
        {currentStep === 1 && (
          <StepBasicInfo
            values={values}
            errors={errors}
            onChange={handleFieldChange}
            onTitleChange={handleTitleChange}
            onSlugChange={handleSlugChange}
            headingRef={headingRef}
          />
        )}

        {currentStep === 2 && (
          <StepDurationStructure
            values={values}
            errors={errors}
            onChange={handleFieldChange}
            headingRef={headingRef}
          />
        )}

        {currentStep === 3 && (
          <StepPricingEnrollment
            values={values}
            errors={errors}
            onChange={handleFieldChange}
            headingRef={headingRef}
          />
        )}

        {currentStep === 4 && (
          <StepReviewCreate
            values={values}
            mode={mode}
            onJumpToStep={goToStep}
            onOpenPreview={openPreview}
            headingRef={headingRef}
          />
        )}

        {/* Navigation Footer */}
        <div className="pt-5 border-t border-slate-200/80 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            {currentStep > 1 && (
              <button
                type="button"
                disabled={saving}
                onClick={handleBack}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}

            <button
              type="button"
              onClick={() => openPreview("detail")}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-[#F2F6FF] hover:text-[#2458CC] hover:border-[#2458CC]/30 text-slate-700 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              Preview
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            {currentStep < 4 ? (
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitCourse("draft")}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#2458CC] text-[#2458CC] hover:bg-[#F2F6FF] text-xs sm:text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {saving && savingTarget === "draft" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {mode === "create" ? "Save as Draft" : "Save Draft"}
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitCourse("published")}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {saving && savingTarget === "published" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {mode === "create" ? "Create & Publish" : "Save & Publish"}
                </button>
              </>
            )}
          </div>
        </div>
      </form>

      {/* Live Unsaved Student-Facing Preview */}
      <CoursePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        course={previewCourse}
        initialTab={previewTab}
      />
    </div>
  );
}
