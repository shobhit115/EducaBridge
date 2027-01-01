"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  IndianRupee,
  Lock,
  Users,
  Video,
  X,
} from "lucide-react";
import { toast } from "@/lib/toast";
import type {
  BatchDTO,
  BatchStatus,
  BatchType,
  WeeklyScheduleSlot,
} from "../types/batch.types";
import {
  WEEKDAY_OPTIONS,
  computeEndTime,
  detectPlannedOverlaps,
  formatTime12h,
  formatWeeklySummary,
  generatePlannedSessions,
  type PlannedSessionPreview,
} from "../services/schedule-generator";
import { BatchCalendarPreview } from "./BatchCalendarPreview";

interface TeacherOption {
  id: string;
  full_name: string;
  email: string;
}

interface BatchFormProps {
  courseId: string;
  courseTitle?: string;
  /** Parent course publication status — only published courses allow "open" batches */
  courseStatus?: "draft" | "published" | "archived";
  /** Fixed by course: weeks total */
  defaultDurationWeeks?: number;
  /** Fixed by course: number of classes per week */
  defaultSessionsPerWeek?: number;
  /** Fixed by course: duration of each session in minutes */
  defaultSessionDuration?: number;
  /** Fixed by course: fee in INR */
  defaultCourseFee?: number;
  teachers: TeacherOption[];
  initialBatch?: BatchDTO | null;
  onSuccess: () => void;
  onCancel: () => void;
}

function addWeeksIso(startIso: string, weeks: number): string {
  if (!startIso) return "";
  const d = new Date(`${startIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.max(1, weeks) * 7 - 1);
  return d.toISOString().slice(0, 10);
}

function pickInitialWeekdays(
  count: number,
  startTime: string,
  durationMinutes: number
): WeeklyScheduleSlot[] {
  const presets: Record<number, number[]> = {
    1: [6],
    2: [2, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 4, 5],
    6: [1, 2, 3, 4, 5, 6],
    7: [0, 1, 2, 3, 4, 5, 6],
  };
  const days = presets[Math.max(1, Math.min(7, count))] ?? [1, 3, 5];
  return days.map((weekday) => ({ weekday, startTime, durationMinutes }));
}

const BATCH_STEPS = [
  { num: 1 as const, label: "Batch Details", desc: "Name, start date, teacher & capacity" },
  { num: 2 as const, label: "Days, Times & Preview", desc: "Pick class days and review live schedule" },
];

export function BatchForm({
  courseId,
  courseTitle = "Course",
  courseStatus = "draft",
  defaultDurationWeeks = 12,
  defaultSessionsPerWeek = 3,
  defaultSessionDuration = 60,
  defaultCourseFee,
  teachers,
  initialBatch,
  onSuccess,
  onCancel,
}: BatchFormProps) {
  const isEdit = Boolean(initialBatch);
  const canOpenEnrolment = courseStatus === "published";
  const hasEnrolledStudents = (initialBatch?.enrolledCount ?? 0) > 0;
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  // Course-locked values (cannot be overridden per batch)
  const fixedWeeks = Math.max(1, Math.min(104, Math.round(defaultDurationWeeks || 12)));
  const fixedDaysPerWeek = Math.max(1, Math.min(7, Math.round(defaultSessionsPerWeek || 3)));
  const fixedSessionMinutes = Math.max(15, Math.min(360, Math.round(defaultSessionDuration || 60)));

  const todayIso = new Date().toISOString().slice(0, 10);

  // 2-step wizard state (Create mode)
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: Batch Details
  const [batchName, setBatchName] = useState(
    initialBatch?.batchName ?? `${courseTitle} — New Cohort`
  );
  const [batchType] = useState<BatchType>(initialBatch?.batchType ?? "weekday");
  const [startDate, setStartDate] = useState(
    initialBatch?.startDate ? initialBatch.startDate.slice(0, 10) : todayIso
  );
  const [timezone, setTimezone] = useState(initialBatch?.timezone ?? "IST (UTC+5:30)");
  const [teacherId, setTeacherId] = useState(initialBatch?.teacherId ?? "");
  const [capacity, setCapacity] = useState(
    initialBatch?.capacity ? String(initialBatch.capacity) : "10"
  );
  const [meetingLink, setMeetingLink] = useState(initialBatch?.meetingLink ?? "");
  const [status, setStatus] = useState<BatchStatus>(
    initialBatch?.status ?? (canOpenEnrolment ? "open" : "upcoming")
  );

  // Derived end date (strictly fixed from startDate + course duration)
  const computedEndDate = isEdit
    ? initialBatch?.endDate
      ? initialBatch.endDate.slice(0, 10)
      : addWeeksIso(startDate, fixedWeeks)
    : addWeeksIso(startDate, fixedWeeks);

  // Legacy edit fields
  const [schedule, setSchedule] = useState(initialBatch?.schedule ?? "Mon, Wed, Fri");
  const [classTimings, setClassTimings] = useState(
    initialBatch?.classTimings ?? "7:00 PM – 8:00 PM"
  );

  // Step 2: Day selection & times (count strictly locked to fixedDaysPerWeek)
  const [defaultStartTime, setDefaultStartTime] = useState("19:00");
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklyScheduleSlot[]>(() =>
    pickInitialWeekdays(fixedDaysPerWeek, "19:00", fixedSessionMinutes)
  );
  // Manual overrides on top of auto-generated sessions (null means auto-computed)
  const [manualSessions, setManualSessions] = useState<PlannedSessionPreview[] | null>(null);
  const [saving, setSaving] = useState(false);

  const exactDaysSelected = weeklySchedule.length === fixedDaysPerWeek;

  const weeklySummary = useMemo(
    () => formatWeeklySummary(weeklySchedule, timezone),
    [weeklySchedule, timezone]
  );

  // Auto-computed live session preview whenever inputs change
  const autoSessions = useMemo(() => {
    if (!startDate || !computedEndDate || !exactDaysSelected) return [];
    return generatePlannedSessions({
      startDate,
      endDate: computedEndDate,
      weeklySchedule,
      holidays: [],
      timezone,
      courseTitle,
    });
  }, [startDate, computedEndDate, exactDaysSelected, weeklySchedule, timezone, courseTitle]);

  const plannedSessions = manualSessions ?? autoSessions;
  const overlapCount = useMemo(
    () => detectPlannedOverlaps(plannedSessions).length,
    [plannedSessions]
  );

  const focusHeading = () => {
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: false });
    });
  };

  const toggleWeekday = (weekday: number) => {
    setManualSessions(null); // reset preview to match new weekday pattern
    setWeeklySchedule((prev) => {
      const exists = prev.some((s) => s.weekday === weekday);
      if (exists) {
        return prev.filter((s) => s.weekday !== weekday);
      }
      if (prev.length >= fixedDaysPerWeek) {
        toast.info(
          `This course runs ${fixedDaysPerWeek} ${
            fixedDaysPerWeek === 1 ? "day" : "days"
          } per week. Unselect a day first to swap.`
        );
        return prev;
      }
      return [
        ...prev,
        { weekday, startTime: defaultStartTime, durationMinutes: fixedSessionMinutes },
      ].sort((a, b) => a.weekday - b.weekday);
    });
  };

  const updateSlotTime = (weekday: number, startTime: string) => {
    setManualSessions(null);
    setWeeklySchedule((prev) =>
      prev.map((s) =>
        s.weekday === weekday ? { ...s, startTime, durationMinutes: fixedSessionMinutes } : s
      )
    );
  };

  const applyStartTimeToAll = (timeVal: string) => {
    setManualSessions(null);
    setWeeklySchedule((prev) =>
      prev.map((s) => ({ ...s, startTime: timeVal, durationMinutes: fixedSessionMinutes }))
    );
    toast.success("Start time applied to all selected days.");
  };

  const handleRegenerate = (preserveManualEdits: boolean) => {
    if (!preserveManualEdits || !manualSessions) {
      setManualSessions(null);
      return;
    }
    const manual = manualSessions.filter((s) => s.isManuallyEdited || s.isExtra);
    const manualDates = new Set(manual.map((m) => m.date));
    const merged = [...autoSessions.filter((f) => !manualDates.has(f.date)), ...manual].sort(
      (a, b) => new Date(a.scheduledAtIso).getTime() - new Date(b.scheduledAtIso).getTime()
    );
    setManualSessions(merged.map((s, idx) => ({ ...s, sessionNumber: idx + 1 })));
  };

  const goToStep2 = () => {
    if (batchName.trim().length < 2) {
      toast.error("Batch name must be at least 2 characters.");
      return;
    }
    if (!startDate) {
      toast.error("Please choose a start date.");
      return;
    }
    if (!Number.isFinite(Number(capacity)) || Number(capacity) < 1) {
      toast.error("Max capacity must be at least 1 student.");
      return;
    }
    setStep(2);
    focusHeading();
  };

  const submitBatch = async () => {
    if (!isEdit) {
      if (step !== 2) return;
      if (!exactDaysSelected) {
        toast.error(
          `Please select exactly ${fixedDaysPerWeek} ${
            fixedDaysPerWeek === 1 ? "day" : "days"
          } per week to match the course.`
        );
        return;
      }
      if (plannedSessions.length === 0) {
        toast.error("At least one class session must be scheduled.");
        return;
      }
      if (overlapCount > 0) {
        toast.error("Please resolve overlapping sessions before creating the batch.");
        return;
      }
    }

    if (
      isEdit &&
      hasEnrolledStudents &&
      !window.confirm(
        "This batch already has enrolled students. Are you sure you want to update its details?"
      )
    ) {
      return;
    }

    setSaving(true);
    try {
      const payload = isEdit
        ? {
            courseId,
            batchName,
            batchType,
            startDate: startDate || null,
            endDate: computedEndDate || null,
            schedule,
            classTimings,
            timezone,
            teacherId: teacherId || null,
            capacity: Number(capacity),
            meetingLink: meetingLink.trim() || null,
            status: !canOpenEnrolment && status === "open" ? "upcoming" : status,
          }
        : {
            courseId,
            batchName: batchName.trim(),
            batchType: weeklySchedule.some((s) => s.weekday === 0 || s.weekday === 6)
              ? "weekend"
              : "weekday",
            startDate,
            endDate: computedEndDate,
            schedule: weeklySummary.schedule,
            classTimings: weeklySummary.classTimings,
            timezone,
            sessionsPerWeek: fixedDaysPerWeek,
            defaultDurationMinutes: fixedSessionMinutes,
            weeklySchedule,
            holidays: [],
            plannedSessions,
            teacherId: teacherId || null,
            capacity: Number(capacity),
            // Price always follows the parent course
            price: null,
            meetingLink: meetingLink.trim() || null,
            status: !canOpenEnrolment && status === "open" ? "upcoming" : status,
          };

      const url = isEdit ? `/api/admin/batches/${initialBatch!.id}` : "/api/admin/batches";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save batch.");
        setSaving(false);
        return;
      }

      setSaving(false);
      toast.success(
        isEdit
          ? "Batch updated successfully."
          : `Batch created with ${plannedSessions.length} scheduled sessions.`
      );
      onSuccess();
    } catch {
      toast.error("Network error while saving batch.");
      setSaving(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEdit && step === 1) {
      goToStep2();
      return;
    }
    void submitBatch();
  };

  // Edit Mode — clean layout, price fixed by course
  if (isEdit) {
    return (
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2458CC]">
              Edit Batch
            </p>
            <h3 className="text-lg font-black text-[#09265D]">
              {initialBatch?.batchName}{" "}
              <span className="font-mono text-xs font-bold text-slate-400">
                ({initialBatch?.batchCode})
              </span>
            </h3>
          </div>
          <Link
            href={`/admin/batches/${initialBatch!.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2F6FF] text-[#2458CC] text-xs font-bold hover:bg-[#E3ECFF] transition-colors"
          >
            Open Batch Page
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Batch Name *</label>
            <input
              type="text"
              required
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
            />
          </div>
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-700">Batch Code</span>
            <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono font-bold text-[#2458CC] flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>{initialBatch?.batchCode || "EBA-"}</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Assigned Teacher</label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
            >
              <option value="">Unassigned</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BatchStatus)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
            >
              <option value="upcoming">Upcoming</option>
              <option value="open" disabled={!canOpenEnrolment}>
                Open for Enrolment {!canOpenEnrolment ? "(Publish course first)" : ""}
              </option>
              <option value="ongoing">Ongoing</option>
              <option value="full">Full</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Schedule Summary</label>
            <input
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Class Timings</label>
            <input
              type="text"
              value={classTimings}
              onChange={(e) => setClassTimings(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Max Capacity</label>
            <input
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Course Fee</label>
            <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-[#09265D] flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>
                ₹{(defaultCourseFee ?? initialBatch?.price ?? 0).toLocaleString("en-IN")} (fixed by course)
              </span>
            </div>
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Meeting Link</label>
            <input
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="https://meet.google.com/xxx-xxxx-xxx"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
            />
            <p className="text-[11px] text-slate-500">
              Updating this link also updates upcoming scheduled sessions for this batch.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </form>
    );
  }

  // Create Mode — Streamlined 2-Step Wizard
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header + Close */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2458CC]">
            Create Batch · {courseTitle}
          </p>
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="text-lg sm:text-xl font-black text-[#09265D] tracking-tight mt-0.5 focus:outline-none"
          >
            {BATCH_STEPS[step - 1].label}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{BATCH_STEPS[step - 1].desc}</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close modal"
          className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-[#09265D] hover:bg-slate-50 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Fixed Course Standards Bar (read-only) */}
      <div className="rounded-2xl bg-[#F2F6FF] border border-[#2458CC]/20 px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#2458CC]">
          <Lock className="w-3.5 h-3.5" />
          Fixed by Course:
        </span>
        <span className="inline-flex items-center gap-1 text-[#09265D] font-semibold">
          <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
          {fixedWeeks} weeks
        </span>
        <span className="inline-flex items-center gap-1 text-[#09265D] font-semibold">
          <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
          {fixedDaysPerWeek} {fixedDaysPerWeek === 1 ? "day" : "days"}/week · {fixedSessionMinutes} min each
        </span>
        {defaultCourseFee !== undefined && (
          <span className="inline-flex items-center gap-1 text-[#09265D] font-semibold">
            <IndianRupee className="w-3.5 h-3.5 text-[#2458CC]" />
            ₹{defaultCourseFee.toLocaleString("en-IN")}
          </span>
        )}
      </div>

      {/* Clean 2-Step Stepper */}
      <nav aria-label="Batch creation progress" className="grid grid-cols-2 gap-3">
        {BATCH_STEPS.map((s) => {
          const isCurrent = step === s.num;
          const isDone = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              disabled={s.num > step}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => {
                if (s.num < step) {
                  setStep(s.num);
                  focusHeading();
                }
              }}
              className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all ${
                isCurrent
                  ? "border-[#2458CC] bg-white shadow-sm"
                  : isDone
                  ? "border-emerald-200 bg-emerald-50/50 cursor-pointer"
                  : "border-slate-200 bg-slate-50/70 opacity-70 cursor-default"
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                  isCurrent
                    ? "bg-[#2458CC] text-white"
                    : isDone
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : s.num}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-extrabold text-[#09265D] truncate">
                  {s.label}
                </span>
                <span className="hidden sm:block text-[11px] text-slate-500 truncate">
                  {s.desc}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* STEP 1: Batch Details */}
      {step === 1 && (
        <div className="space-y-4 eb-step-enter">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="batch-name" className="block text-xs font-bold text-slate-700">
                  Batch Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="batch-name"
                  type="text"
                  required
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g., French A1 Evening Cohort — Jan 2027"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-slate-700">
                  Batch Code <span className="text-slate-400 font-medium">(Auto)</span>
                </span>
                <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white/80 text-sm font-mono font-bold text-[#2458CC] flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>EBA-#</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="batch-startDate" className="block text-xs font-bold text-slate-700">
                  Start Date <span className="text-red-500">*</span>
                </label>
                <input
                  id="batch-startDate"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setManualSessions(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <span className="block text-xs font-bold text-slate-700">
                  Calculated End Date <span className="text-slate-400 font-medium">(Fixed {fixedWeeks} weeks)</span>
                </span>
                <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white/80 text-sm font-bold text-[#09265D] flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#2458CC]" />
                    {computedEndDate || "—"}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Auto from course duration
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="batch-teacher" className="block text-xs font-bold text-slate-700">
                  Assigned Teacher
                </label>
                <select
                  id="batch-teacher"
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                >
                  <option value="">Assign later</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="batch-capacity" className="block text-xs font-bold text-slate-700">
                  Max Capacity <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="batch-capacity"
                    type="number"
                    min={1}
                    required
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="batch-timezone" className="block text-xs font-bold text-slate-700">
                  Time Zone
                </label>
                <select
                  id="batch-timezone"
                  value={timezone}
                  onChange={(e) => {
                    setTimezone(e.target.value);
                    setManualSessions(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                >
                  <option value="IST (UTC+5:30)">IST (UTC+5:30)</option>
                  <option value="UTC (UTC+0:00)">UTC (UTC+0:00)</option>
                  <option value="CET (UTC+1:00)">CET (UTC+1:00)</option>
                  <option value="GST (UTC+4:00)">GST (UTC+4:00)</option>
                  <option value="EST (UTC-5:00)">EST (UTC-5:00)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="batch-status" className="block text-xs font-bold text-slate-700">
                  Initial Status
                </label>
                <select
                  id="batch-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BatchStatus)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                >
                  <option value="open" disabled={!canOpenEnrolment}>
                    Open for Enrolment {!canOpenEnrolment ? "(Publish course first)" : ""}
                  </option>
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                </select>
                {!canOpenEnrolment && (
                  <p className="text-[11px] font-semibold text-amber-700">
                    Course is {courseStatus}. Publish it first to open enrolment.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <label htmlFor="batch-meetingLink" className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-[#2458CC]" />
                Live Class Meeting Link <span className="text-slate-400 font-medium">(Optional — can add/edit later)</span>
              </label>
              <input
                id="batch-meetingLink"
                type="url"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder="https://meet.google.com/xxx-xxxx-xxx"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Day Selection, Times & Inline Responsive Session Preview */}
      {step === 2 && (
        <div className="space-y-5 eb-step-enter">
          {/* Weekday Selector (Strictly equal to course days/week) */}
          <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-extrabold text-[#09265D]">
                  Choose Exactly {fixedDaysPerWeek} Class{" "}
                  {fixedDaysPerWeek === 1 ? "Day" : "Days"} Per Week
                </p>
                <p className="text-xs text-slate-500">
                  Days per week ({fixedDaysPerWeek}) and class duration ({fixedSessionMinutes} min) are fixed by the course.
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  exactDaysSelected
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                {weeklySchedule.length} / {fixedDaysPerWeek} selected
              </span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {WEEKDAY_OPTIONS.map((w) => {
                const active = weeklySchedule.some((s) => s.weekday === w.weekday);
                const disabled = !active && weeklySchedule.length >= fixedDaysPerWeek;
                return (
                  <button
                    key={w.weekday}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleWeekday(w.weekday)}
                    className={`py-2.5 px-2 rounded-xl border-2 text-xs font-extrabold transition-all cursor-pointer ${
                      active
                        ? "bg-[#2458CC] text-white border-[#2458CC] shadow-sm"
                        : disabled
                        ? "bg-slate-100 text-slate-400 border-slate-200 opacity-70 hover:opacity-100"
                        : "bg-white text-slate-700 border-slate-200 hover:border-[#2458CC]/40"
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>

            {/* Quick Start Time Setter */}
            {weeklySchedule.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor="batch-defaultStart" className="font-bold text-slate-700">
                    Set all start times:
                  </label>
                  <input
                    id="batch-defaultStart"
                    type="time"
                    value={defaultStartTime}
                    onChange={(e) => setDefaultStartTime(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                  />
                  <button
                    type="button"
                    onClick={() => applyStartTimeToAll(defaultStartTime)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#2458CC]/40 hover:text-[#2458CC] font-bold text-slate-700 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>

                <span className="text-xs font-semibold text-slate-500">
                  {weeklySummary.schedule}
                </span>
              </div>
            )}

            {/* Per-day timing table */}
            {weeklySchedule.length > 0 && (
              <div className="overflow-x-auto bg-white rounded-xl border border-slate-200/80">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="py-2.5 px-3">Day</th>
                      <th className="py-2.5 px-3">Start Time</th>
                      <th className="py-2.5 px-3">Duration</th>
                      <th className="py-2.5 px-3">Ends At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {weeklySchedule.map((slot) => {
                      const label =
                        WEEKDAY_OPTIONS.find((w) => w.weekday === slot.weekday)?.label || "";
                      return (
                        <tr key={slot.weekday}>
                          <td className="py-2 px-3 font-extrabold text-[#09265D]">{label}</td>
                          <td className="py-2 px-3">
                            <input
                              type="time"
                              value={slot.startTime}
                              onChange={(e) => updateSlotTime(slot.weekday, e.target.value)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                            />
                          </td>
                          <td className="py-2 px-3 text-slate-600 font-semibold whitespace-nowrap">
                            {fixedSessionMinutes} min
                          </td>
                          <td className="py-2 px-3 text-slate-600 font-medium whitespace-nowrap">
                            {formatTime12h(computeEndTime(slot.startTime, fixedSessionMinutes))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Inline Responsive Session Preview */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-[#09265D]">
                Live Session Schedule Preview
              </h4>
              <span className="text-xs text-slate-500">
                {startDate} → {computedEndDate} ({timezone})
              </span>
            </div>

            {exactDaysSelected ? (
              <BatchCalendarPreview
                sessions={plannedSessions}
                timezone={timezone}
                startDate={startDate}
                allowHolidays={false}
                onChangeSessions={setManualSessions}
                onRegenerate={handleRegenerate}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/60 p-6 text-center text-xs sm:text-sm text-amber-900">
                Select{" "}
                <strong>
                  {fixedDaysPerWeek - weeklySchedule.length} more{" "}
                  {fixedDaysPerWeek - weeklySchedule.length === 1 ? "day" : "days"}
                </strong>{" "}
                above to preview all generated class sessions.
              </div>
            )}
          </section>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200/80">
        <button
          type="button"
          onClick={
            step === 1
              ? onCancel
              : () => {
                  setStep(1);
                  focusHeading();
                }
          }
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {step === 1 ? "Cancel" : "Back"}
        </button>

        {step === 1 ? (
          <button
            key="batch-step1-continue"
            type="button"
            onClick={goToStep2}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <span>Continue to Schedule &amp; Preview</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            key="batch-step2-create"
            type="button"
            onClick={() => void submitBatch()}
            disabled={saving || !exactDaysSelected || overlapCount > 0}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {saving
                ? "Creating Batch…"
                : `Create Batch (${plannedSessions.length} sessions)`}
            </span>
          </button>
        )}
      </div>
    </form>
  );
}
