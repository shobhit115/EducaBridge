"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Plus,
  Trash2,
} from "lucide-react";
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
  validateWeeklySchedule,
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

export function BatchForm({
  courseId,
  courseTitle = "Course",
  teachers,
  initialBatch,
  onSuccess,
  onCancel,
}: BatchFormProps) {
  const isEdit = Boolean(initialBatch);
  const hasEnrolledStudents = (initialBatch?.enrolledCount ?? 0) > 0;

  const todayIso = new Date().toISOString().slice(0, 10);

  // Step state (used for Create wizard)
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Batch Details
  const [batchName, setBatchName] = useState(
    initialBatch?.batchName ?? `${courseTitle} — New Cohort`
  );
  const [batchCode, setBatchCode] = useState(initialBatch?.batchCode ?? "");
  const [batchType, setBatchType] = useState<BatchType>(initialBatch?.batchType ?? "weekday");
  const [startDate, setStartDate] = useState(
    initialBatch?.startDate ? initialBatch.startDate.slice(0, 10) : todayIso
  );
  const [durationWeeks, setDurationWeeks] = useState(12);
  const [endDate, setEndDate] = useState(
    initialBatch?.endDate ? initialBatch.endDate.slice(0, 10) : addWeeksIso(todayIso, 12)
  );
  const [timezone, setTimezone] = useState(initialBatch?.timezone ?? "IST (UTC+5:30)");
  const [teacherId, setTeacherId] = useState(initialBatch?.teacherId ?? "");
  const [capacity, setCapacity] = useState(
    initialBatch?.capacity ? String(initialBatch.capacity) : "15"
  );
  const [price, setPrice] = useState(
    initialBatch?.price !== null && initialBatch?.price !== undefined
      ? String(initialBatch.price)
      : ""
  );
  const [meetingLink, setMeetingLink] = useState(initialBatch?.meetingLink ?? "");
  const [status, setStatus] = useState<BatchStatus>(initialBatch?.status ?? "open");

  // Legacy edit fields
  const [schedule, setSchedule] = useState(initialBatch?.schedule ?? "Mon, Wed, Fri");
  const [classTimings, setClassTimings] = useState(
    initialBatch?.classTimings ?? "7:00 PM – 8:00 PM"
  );

  // Step 2: Weekly Schedule Configuration
  const [sessionsPerWeek, setSessionsPerWeek] = useState(3);
  const [defaultDuration, setDefaultDuration] = useState(60);
  const [defaultStartTime, setDefaultStartTime] = useState("19:00");
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklyScheduleSlot[]>([
    { weekday: 1, startTime: "19:00", durationMinutes: 60 },
    { weekday: 3, startTime: "19:00", durationMinutes: 60 },
    { weekday: 5, startTime: "19:00", durationMinutes: 60 },
  ]);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [holidayInput, setHolidayInput] = useState("");

  // Step 3: Planned Sessions Preview
  const [plannedSessions, setPlannedSessions] = useState<PlannedSessionPreview[]>([]);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const weeklyValidation = useMemo(
    () => validateWeeklySchedule(weeklySchedule, sessionsPerWeek),
    [weeklySchedule, sessionsPerWeek]
  );

  const weeklySummary = useMemo(
    () => formatWeeklySummary(weeklySchedule, timezone),
    [weeklySchedule, timezone]
  );

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (val && durationWeeks > 0) {
      setEndDate(addWeeksIso(val, durationWeeks));
    }
  };

  const handleDurationWeeksChange = (weeks: number) => {
    setDurationWeeks(weeks);
    if (startDate && weeks > 0) {
      setEndDate(addWeeksIso(startDate, weeks));
    }
  };

  const toggleWeekday = (weekday: number) => {
    setWeeklySchedule((prev) => {
      const exists = prev.some((s) => s.weekday === weekday);
      if (exists) return prev.filter((s) => s.weekday !== weekday);
      return [
        ...prev,
        { weekday, startTime: defaultStartTime, durationMinutes: defaultDuration },
      ];
    });
  };

  const updateSlot = (weekday: number, patch: Partial<WeeklyScheduleSlot>) => {
    setWeeklySchedule((prev) =>
      prev.map((s) => (s.weekday === weekday ? { ...s, ...patch } : s))
    );
  };

  const addHoliday = () => {
    if (!holidayInput || holidays.includes(holidayInput)) return;
    setHolidays((prev) => [...prev, holidayInput].sort());
    setHolidayInput("");
  };

  const regenerateSchedule = (preserveManualEdits: boolean) => {
    const fresh = generatePlannedSessions({
      startDate,
      endDate,
      weeklySchedule,
      holidays,
      timezone,
      courseTitle,
    });
    if (!preserveManualEdits) {
      setPlannedSessions(fresh);
      return;
    }
    const manual = plannedSessions.filter((s) => s.isManuallyEdited || s.isExtra);
    const manualDates = new Set(manual.map((m) => m.date));
    const merged = [...fresh.filter((f) => !manualDates.has(f.date)), ...manual].sort(
      (a, b) => new Date(a.scheduledAtIso).getTime() - new Date(b.scheduledAtIso).getTime()
    );
    setPlannedSessions(merged.map((s, idx) => ({ ...s, sessionNumber: idx + 1 })));
  };

  const toggleHolidayFromCalendar = (dateStr: string) => {
    const isAlready = holidays.includes(dateStr);
    const nextHolidays = isAlready
      ? holidays.filter((h) => h !== dateStr)
      : [...holidays, dateStr].sort();
    setHolidays(nextHolidays);

    if (!isAlready) {
      // Remove any non-extra session on that holiday date
      const filtered = plannedSessions
        .filter((s) => s.date !== dateStr)
        .map((s, idx) => ({ ...s, sessionNumber: idx + 1 }));
      setPlannedSessions(filtered);
    } else {
      const fresh = generatePlannedSessions({
        startDate,
        endDate,
        weeklySchedule,
        holidays: nextHolidays,
        timezone,
        courseTitle,
      });
      setPlannedSessions(fresh);
    }
  };

  const goNext = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (batchName.trim().length < 2) {
        setErrorMsg("Batch name must be at least 2 characters.");
        return;
      }
      if (!startDate || !endDate) {
        setErrorMsg("Start date and end date are required.");
        return;
      }
      if (new Date(endDate) < new Date(startDate)) {
        setErrorMsg("End date cannot be before start date.");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!weeklyValidation.valid) {
        setErrorMsg(weeklyValidation.error);
        return;
      }
      if (plannedSessions.length === 0) {
        regenerateSchedule(false);
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (plannedSessions.length === 0) {
        setErrorMsg("At least one class session must be planned before confirming.");
        return;
      }
      if (detectPlannedOverlaps(plannedSessions).length > 0) {
        setErrorMsg("Please resolve overlapping sessions before continuing.");
        return;
      }
      setStep(4);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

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
            batchCode: batchCode || undefined,
            batchType,
            startDate: startDate || null,
            endDate: endDate || null,
            schedule,
            classTimings,
            timezone,
            teacherId: teacherId || null,
            capacity: Number(capacity),
            price: price !== "" ? Number(price) : null,
            meetingLink: meetingLink || null,
            status,
          }
        : {
            courseId,
            batchName,
            batchCode: batchCode || undefined,
            batchType: weeklySchedule.some((s) => s.weekday === 0 || s.weekday === 6)
              ? "weekend"
              : "weekday",
            startDate,
            endDate,
            schedule: weeklySummary.schedule,
            classTimings: weeklySummary.classTimings,
            timezone,
            sessionsPerWeek,
            defaultDurationMinutes: defaultDuration,
            weeklySchedule,
            holidays,
            plannedSessions,
            teacherId: teacherId || null,
            capacity: Number(capacity),
            price: price !== "" ? Number(price) : null,
            meetingLink: meetingLink || null,
            status,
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
        setErrorMsg(data.error || "Failed to save batch.");
        setSaving(false);
        return;
      }

      setSaving(false);
      onSuccess();
    } catch {
      setErrorMsg("Network error while saving batch.");
      setSaving(false);
    }
  };

  // Fast Edit Mode for existing batches
  if (isEdit) {
    return (
      <form
        onSubmit={handleSubmit}
        className="bg-[#F5F8FF] rounded-2xl border border-slate-200 p-5 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#09265D]">
            Edit Batch ({initialBatch?.batchCode})
          </h3>
          <Link
            href={`/admin/batches/${initialBatch!.id}`}
            className="text-xs font-semibold text-[#2458CC] hover:underline"
          >
            Open Full Schedule Manager →
          </Link>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Batch Name *</label>
            <input
              type="text"
              required
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Batch Code</label>
            <input
              type="text"
              value={batchCode}
              onChange={(e) => setBatchCode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Assigned Teacher</label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            >
              <option value="">Unassigned</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BatchStatus)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            >
              <option value="upcoming">Upcoming</option>
              <option value="open">Open</option>
              <option value="ongoing">Ongoing</option>
              <option value="full">Full</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Schedule Summary</label>
            <input
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Class Timings</label>
            <input
              type="text"
              value={classTimings}
              onChange={(e) => setClassTimings(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Capacity</label>
            <input
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Meeting Link</label>
            <input
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </form>
    );
  }

  const steps = [
    { num: 1, label: "Batch Details" },
    { num: 2, label: "Weekly Schedule" },
    { num: 3, label: "Calendar Preview" },
    { num: 4, label: "Review & Confirm" },
  ] as const;

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#F5F8FF] rounded-2xl border border-slate-200 p-5 space-y-5 text-xs"
    >
      {/* Wizard Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {steps.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => {
              if (s.num < step) setStep(s.num);
            }}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all ${
              step === s.num
                ? "bg-[#2458CC] text-white border-[#2458CC]"
                : step > s.num
                ? "bg-white text-[#09265D] border-emerald-300 cursor-pointer"
                : "bg-white/60 text-slate-400 border-slate-200"
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                step === s.num
                  ? "bg-white text-[#2458CC]"
                  : step > s.num
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              {s.num}
            </span>
            <span className="font-semibold truncate">{s.label}</span>
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STEP 1: Batch Details */}
      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Batch Name *</label>
            <input
              type="text"
              required
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Batch Code (Auto if blank)
            </label>
            <input
              type="text"
              value={batchCode}
              onChange={(e) => setBatchCode(e.target.value.toUpperCase())}
              placeholder="e.g. FR-A1-2026"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Assigned Teacher</label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            >
              <option value="">Assign later</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Start Date *</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Duration (Weeks)
            </label>
            <input
              type="number"
              min={1}
              max={52}
              value={durationWeeks}
              onChange={(e) => handleDurationWeeksChange(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">End Date *</label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Max Capacity *</label>
            <input
              type="number"
              min={1}
              required
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Time Zone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            >
              <option value="IST (UTC+5:30)">IST (UTC+5:30)</option>
              <option value="UTC (UTC+0:00)">UTC (UTC+0:00)</option>
              <option value="CET (UTC+1:00)">CET (UTC+1:00)</option>
              <option value="GST (UTC+4:00)">GST (UTC+4:00)</option>
              <option value="EST (UTC-5:00)">EST (UTC-5:00)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Custom Fee (INR, Optional)
            </label>
            <input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Uses course fee"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Initial Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BatchStatus)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            >
              <option value="open">Open for Enrolment</option>
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-semibold text-slate-600 mb-1">
              Google Meet / Live Class Link (Optional)
            </label>
            <input
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="https://meet.google.com/xxx-xxxx-xxx"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
        </div>
      )}

      {/* STEP 2: Interactive Weekly Schedule Selector */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Sessions / Week</label>
              <input
                type="number"
                min={1}
                max={7}
                value={sessionsPerWeek}
                onChange={(e) => setSessionsPerWeek(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Default Start Time</label>
              <input
                type="time"
                value={defaultStartTime}
                onChange={(e) => setDefaultStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Default Duration (mins)
              </label>
              <input
                type="number"
                min={15}
                max={360}
                value={defaultDuration}
                onChange={(e) => setDefaultDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-bold text-[#09265D]">Select Weekdays ({weeklySchedule.length}/{sessionsPerWeek})</p>
              {!weeklyValidation.valid && (
                <span className="text-[11px] font-semibold text-amber-700">
                  Select {sessionsPerWeek} day(s)
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {WEEKDAY_OPTIONS.map((w) => {
                const active = weeklySchedule.some((s) => s.weekday === w.weekday);
                return (
                  <button
                    key={w.weekday}
                    type="button"
                    onClick={() => toggleWeekday(w.weekday)}
                    className={`px-3.5 py-2 rounded-xl border font-semibold cursor-pointer transition-colors ${
                      active
                        ? "bg-[#2458CC] text-white border-[#2458CC]"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>

            {weeklySchedule.length > 0 && (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] text-slate-500 uppercase">
                      <th className="py-2 pr-3">Day</th>
                      <th className="py-2 px-3">Start Time</th>
                      <th className="py-2 px-3">Duration (min)</th>
                      <th className="py-2 pl-3">Ends At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {weeklySchedule.map((slot) => {
                      const label =
                        WEEKDAY_OPTIONS.find((w) => w.weekday === slot.weekday)?.label || "";
                      return (
                        <tr key={slot.weekday}>
                          <td className="py-2 pr-3 font-semibold text-[#09265D]">{label}</td>
                          <td className="py-2 px-3">
                            <input
                              type="time"
                              value={slot.startTime}
                              onChange={(e) =>
                                updateSlot(slot.weekday, { startTime: e.target.value })
                              }
                              className="px-2 py-1 rounded border border-slate-200"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={15}
                              max={360}
                              value={slot.durationMinutes}
                              onChange={(e) =>
                                updateSlot(slot.weekday, {
                                  durationMinutes: Number(e.target.value),
                                })
                              }
                              className="w-20 px-2 py-1 rounded border border-slate-200"
                            />
                          </td>
                          <td className="py-2 pl-3 text-slate-600">
                            {formatTime12h(computeEndTime(slot.startTime, slot.durationMinutes))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Holidays / Excluded Dates */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5">
            <p className="font-bold text-[#09265D]">Optional Holidays / Excluded Dates</p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={holidayInput}
                onChange={(e) => setHolidayInput(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200"
              />
              <button
                type="button"
                onClick={addHoliday}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-[#09265D] hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Holiday
              </button>
            </div>
            {holidays.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {holidays.map((h) => (
                  <span
                    key={h}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold"
                  >
                    {h}
                    <button
                      type="button"
                      onClick={() => setHolidays((prev) => prev.filter((x) => x !== h))}
                      className="cursor-pointer hover:text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: Full Calendar Preview */}
      {step === 3 && (
        <BatchCalendarPreview
          sessions={plannedSessions}
          holidays={holidays}
          timezone={timezone}
          startDate={startDate}
          onChangeSessions={setPlannedSessions}
          onToggleHoliday={toggleHolidayFromCalendar}
          onRegenerate={regenerateSchedule}
        />
      )}

      {/* STEP 4: Review & Confirm */}
      {step === 4 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span>Ready to Create Batch & Generate {plannedSessions.length} Class Sessions</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-600">
            <p>
              <strong>Batch Name:</strong> {batchName}
            </p>
            <p>
              <strong>Date Range:</strong> {startDate} → {endDate}
            </p>
            <p>
              <strong>Weekly Pattern:</strong> {weeklySummary.schedule} ({weeklySummary.classTimings})
            </p>
            <p>
              <strong>Timezone:</strong> {timezone}
            </p>
            <p>
              <strong>Capacity:</strong> {capacity} students
            </p>
            <p>
              <strong>Holidays Excluded:</strong> {holidays.length}
            </p>
            <p className="sm:col-span-2 flex items-center gap-1.5 text-[#09265D] font-semibold">
              <Calendar className="w-4 h-4 text-[#2458CC]" />
              {plannedSessions.length} ClassSession records will be created automatically.
            </p>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={step === 1 ? onCancel : () => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {step === 1 ? "Cancel" : "Back"}
        </button>

        {step < 4 ? (
          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold cursor-pointer"
          >
            <span>{step === 2 ? "Preview Calendar" : "Next"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold cursor-pointer disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? "Creating Batch & Schedule…" : "Confirm & Create Batch"}</span>
          </button>
        )}
      </div>
    </form>
  );
}
