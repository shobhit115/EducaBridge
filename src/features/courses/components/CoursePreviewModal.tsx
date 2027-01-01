"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Calendar,
  CalendarClock,
  Eye,
  LayoutGrid,
  Monitor,
  Smartphone,
  X,
} from "lucide-react";
import type { CourseDTO } from "../types/course.types";
import type { BatchDTO } from "@/features/batches/types/batch.types";
import { CourseCard } from "./CourseCard";
import { CourseDetails } from "./CourseDetails";
import { formatPriceINR, isCourseAvailable } from "../utils/course-metrics";

interface CoursePreviewModalProps {
  open: boolean;
  onClose: () => void;
  course: CourseDTO;
  batches?: BatchDTO[];
  initialTab?: "detail" | "card";
}

export function CoursePreviewModal({
  open,
  onClose,
  course,
  batches = [],
  initialTab = "detail",
}: CoursePreviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tabOverride, setTabOverride] = useState<"detail" | "card" | null>(null);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const viewTab = tabOverride ?? initialTab;

  const handleClose = React.useCallback(() => {
    setTabOverride(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive fallback for click-outside dismiss on browsers without closedby
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        handleClose();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [handleClose]);

  const eligibleBatches = batches.filter(
    (b) => b.status === "open" && b.availableSeats > 0
  );
  const effectiveCourse: CourseDTO =
    batches.length > 0
      ? {
          ...course,
          batchCount: batches.length,
          openBatchCount: eligibleBatches.length,
        }
      : course;

  const isAvailable = isCourseAvailable(effectiveCourse);
  const totalFee =
    (eligibleBatches[0]?.price ?? effectiveCourse.basePrice) +
    (effectiveCourse.registrationFee ?? 0);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="course-preview-heading"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClose={() => {
        if (open) handleClose();
      }}
      {...({ closedby: "any" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className="eb-preview-dialog m-auto w-[min(96vw,1200px)] max-h-[92vh] rounded-3xl bg-[#F5F7FB] p-0 shadow-2xl border border-slate-200/80 open:flex open:flex-col overflow-hidden"
    >
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2F6FF] text-[#2458CC] text-xs font-bold shrink-0">
            <Eye className="w-3.5 h-3.5" />
            Student Preview
          </span>
          <h1
            id="course-preview-heading"
            className="text-sm font-bold text-[#09265D] truncate hidden sm:block"
          >
            {effectiveCourse.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Card / Detail View Switcher */}
          <div
            role="tablist"
            aria-label="Preview mode"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/70"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === "detail"}
              onClick={() => setTabOverride("detail")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewTab === "detail"
                  ? "bg-white text-[#09265D] shadow-2xs"
                  : "text-slate-600 hover:text-[#09265D]"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Course Page
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === "card"}
              onClick={() => setTabOverride("card")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewTab === "card"
                  ? "bg-white text-[#09265D] shadow-2xs"
                  : "text-slate-600 hover:text-[#09265D]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Catalog Card
            </button>
          </div>

          {/* Desktop / Mobile Switcher */}
          <div className="hidden sm:inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/70">
            <button
              type="button"
              aria-label="Desktop preview"
              aria-pressed={viewport === "desktop"}
              onClick={() => setViewport("desktop")}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewport === "desktop"
                  ? "bg-white text-[#09265D] shadow-2xs"
                  : "text-slate-500 hover:text-[#09265D]"
              }`}
            >
              <Monitor className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Mobile preview"
              aria-pressed={viewport === "mobile"}
              onClick={() => setViewport("mobile")}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewport === "mobile"
                  ? "bg-white text-[#09265D] shadow-2xs"
                  : "text-slate-500 hover:text-[#09265D]"
              }`}
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            autoFocus
            onClick={handleClose}
            aria-label="Close preview"
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-[#09265D] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Preview Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div
          className={`mx-auto transition-[max-width] duration-300 ${
            viewport === "mobile" ? "max-w-[390px]" : "max-w-full"
          }`}
        >
          {viewTab === "card" ? (
            <div className="space-y-4">
              <p className="text-xs font-medium text-slate-500 text-center">
                This is the exact card students see on the Courses catalogue page.
              </p>
              <div
                className={`mx-auto ${
                  viewport === "mobile" ? "max-w-full" : "max-w-[540px]"
                }`}
              >
                <CourseCard
                  course={effectiveCourse}
                  isInteractive={false}
                  previewMode
                />
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-6 items-start ${
                viewport === "mobile" ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-3"
              }`}
            >
              <div className={viewport === "mobile" ? "" : "lg:col-span-2"}>
                <CourseDetails course={effectiveCourse} />
              </div>

              {/* Matching Student-Facing Fee & Availability Panel */}
              <aside className="bg-white rounded-3xl border border-slate-200/85 p-6 shadow-xs space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      Course Fee
                    </p>
                    <p className="text-3xl font-black text-[#09265D] tracking-tight mt-0.5">
                      {formatPriceINR(totalFee)}
                    </p>
                    {effectiveCourse.registrationFee ? (
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Includes {formatPriceINR(effectiveCourse.registrationFee)} registration fee
                      </p>
                    ) : null}
                  </div>

                  {isAvailable ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold shrink-0">
                      Available
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px] font-bold shrink-0">
                      <CalendarClock className="w-3 h-3" />
                      Coming Soon
                    </span>
                  )}
                </div>

                {isAvailable ? (
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-[#09265D]">
                      {eligibleBatches.length} open batch
                      {eligibleBatches.length === 1 ? "" : "es"} available
                    </p>
                    <div className="space-y-2">
                      {eligibleBatches.slice(0, 2).map((b) => (
                        <div
                          key={b.id}
                          className="p-3 rounded-2xl bg-[#F5F8FF] border border-[#2458CC]/20 text-xs space-y-0.5"
                        >
                          <p className="font-bold text-[#09265D]">{b.batchName}</p>
                          <p className="text-slate-600">
                            {b.schedule} · {b.classTimings}
                          </p>
                          <p className="text-emerald-700 font-semibold">
                            {b.availableSeats} seats left
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900 leading-relaxed">
                    {effectiveCourse.id === "preview"
                      ? "Unsaved preview — once published with an open batch, students will see batch options and enrollment here. Without an open batch, this course displays Coming Soon."
                      : effectiveCourse.status === "draft"
                      ? "This course is coming soon. Batch schedules and enrollment will open shortly."
                      : "No open batches currently have seats available. New cohorts will be announced soon."}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100">
                  <div className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 bg-slate-50 text-xs font-semibold text-[#09265D]">
                    <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                    <span>Book a Free Demo</span>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Footer Note */}
      <div className="bg-white border-t border-slate-200 px-4 sm:px-6 py-2.5 text-[11px] text-slate-500 flex items-center justify-between gap-2 shrink-0">
        <span>
          Live preview generated from current {effectiveCourse.id === "preview" ? "unsaved form" : "course"} data.
        </span>
        <button
          type="button"
          onClick={handleClose}
          className="font-bold text-[#2458CC] hover:text-[#09265D] cursor-pointer"
        >
          Back to Editor
        </button>
      </div>
    </dialog>
  );
}
