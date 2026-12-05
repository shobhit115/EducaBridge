"use client";

import React, { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import type { BatchDTO, BatchStatus, BatchType } from "../types/batch.types";

interface TeacherOption {
  id: string;
  full_name: string;
  email: string;
}

interface BatchFormProps {
  courseId: string;
  teachers: TeacherOption[];
  initialBatch?: BatchDTO | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function BatchForm({
  courseId,
  teachers,
  initialBatch,
  onSuccess,
  onCancel,
}: BatchFormProps) {
  const isEdit = Boolean(initialBatch);
  const hasEnrolledStudents = (initialBatch?.enrolledCount ?? 0) > 0;

  const [batchName, setBatchName] = useState(initialBatch?.batchName ?? "");
  const [batchCode, setBatchCode] = useState(initialBatch?.batchCode ?? "");
  const [batchType, setBatchType] = useState<BatchType>(initialBatch?.batchType ?? "weekday");
  const [startDate, setStartDate] = useState(
    initialBatch?.startDate ? initialBatch.startDate.slice(0, 10) : ""
  );
  const [endDate, setEndDate] = useState(
    initialBatch?.endDate ? initialBatch.endDate.slice(0, 10) : ""
  );
  const [schedule, setSchedule] = useState(initialBatch?.schedule ?? "Mon, Wed, Fri");
  const [classTimings, setClassTimings] = useState(
    initialBatch?.classTimings ?? "7:00 PM – 8:00 PM"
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
  const [status, setStatus] = useState<BatchStatus>(initialBatch?.status ?? "upcoming");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (
      isEdit &&
      hasEnrolledStudents &&
      !window.confirm(
        "This batch already has enrolled students. Are you sure you want to update its timing, fee, or instructor?"
      )
    ) {
      return;
    }

    setSaving(true);
    try {
      const payload = {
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

  return (
    <form onSubmit={handleSubmit} className="bg-[#F5F8FF] rounded-2xl border border-slate-200 p-5 space-y-4">
      <h3 className="text-sm font-extrabold text-[#09265D]">
        {isEdit ? `Edit Batch (${initialBatch?.batchCode})` : "Create New Batch"}
      </h3>

      {hasEnrolledStudents && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
          Note: This batch has {initialBatch?.enrolledCount} enrolled student(s). Changes require confirmation.
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Batch Name *</label>
          <input
            type="text"
            required
            value={batchName}
            onChange={(e) => setBatchName(e.target.value)}
            placeholder="e.g., Evening Cohort A"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
        {!isEdit && (
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Batch Code (Optional)
            </label>
            <input
              type="text"
              value={batchCode}
              onChange={(e) => setBatchCode(e.target.value.toUpperCase())}
              placeholder="Auto-generated if blank"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-mono"
            />
          </div>
        )}
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Batch Type *</label>
          <select
            value={batchType}
            onChange={(e) => setBatchType(e.target.value as BatchType)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          >
            <option value="weekday">Weekday</option>
            <option value="weekend">Weekend</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Schedule *</label>
          <input
            type="text"
            required
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            placeholder="Mon, Wed, Fri"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Class Timings *</label>
          <input
            type="text"
            required
            value={classTimings}
            onChange={(e) => setClassTimings(e.target.value)}
            placeholder="7:00 PM – 8:00 PM"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Timezone *</label>
          <input
            type="text"
            required
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Capacity *</label>
          <input
            type="number"
            min={Math.max(1, initialBatch?.enrolledCount ?? 1)}
            required
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            Batch Price (INR, optional)
          </label>
          <input
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Uses course fee"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Assigned Instructor</label>
          <select
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          >
            <option value="">Unassigned (TBA)</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name} ({t.email})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Status *</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as BatchStatus)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          >
            <option value="upcoming">Upcoming (Closed)</option>
            <option value="open">Open for Enrolment</option>
            <option value="full">Full</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            Private Meeting Link
          </label>
          <input
            type="url"
            value={meetingLink}
            onChange={(e) => setMeetingLink(e.target.value)}
            placeholder="https://meet.google.com/..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {isEdit ? "Update Batch" : "Create Batch"}
        </button>
      </div>
    </form>
  );
}
