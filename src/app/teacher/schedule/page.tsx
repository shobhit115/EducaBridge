"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Video,
  ExternalLink,
  ClipboardCheck,
  CheckCircle2,
  Plus,
  Edit3,
  Ban,
  X,
  Loader2,
} from "lucide-react";
import type { TeacherSessionDTO } from "@/features/teacher/types/teacher.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";
import { toast } from "@/lib/toast";

type TeacherScheduleTab = "upcoming" | "past" | "daily" | "weekly" | "monthly";

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function TeacherSchedulePage() {
  const [sessions, setSessions] = useState<TeacherSessionDTO[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [batchFilter, setBatchFilter] = useState("All");
  const [tab, setTab] = useState<TeacherScheduleTab>("upcoming");
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [loading, setLoading] = useState(true);

  // Edit / Notes / Conduct / Cancel Modal
  const [selected, setSelected] = useState<TeacherSessionDTO | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTopic, setEditTopic] = useState("");
  const [editScheduledAt, setEditScheduledAt] = useState("");
  const [editDuration, setEditDuration] = useState(60);
  const [editMeetingUrl, setEditMeetingUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Create Session Modal
  const [showCreate, setShowCreate] = useState(false);
  const [newBatchId, setNewBatchId] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [newScheduledAt, setNewScheduledAt] = useState("");
  const [newDuration, setNewDuration] = useState(60);
  const [newMeetingUrl, setNewMeetingUrl] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/schedule");
      if (!res.ok) {
        toast.error("Failed to load teaching schedule.");
        return;
      }
      const data = await res.json();
      setSessions(data.sessions || []);
      const bList = data.batches || [];
      setBatches(bList);
      if (bList.length > 0 && !newBatchId) {
        setNewBatchId(bList[0].id);
      }
    } catch {
      toast.error("Network error loading teaching schedule.");
    } finally {
      setLoading(false);
    }
  }, [newBatchId]);

  useEffect(() => {
    load();
  }, [load]);

  const openSessionModal = (s: TeacherSessionDTO) => {
    setSelected(s);
    setEditTitle(s.title);
    setEditTopic(s.topic || "");
    setEditScheduledAt(toLocalInputValue(s.scheduledAt));
    setEditDuration(s.durationMinutes);
    setEditMeetingUrl(s.meetingUrl || "");
    setNotes(s.notes || "");
  };

  const filtered = useMemo(() => {
    const byBatch =
      batchFilter === "All" ? sessions : sessions.filter((s) => s.batchId === batchFilter);
    if (tab === "upcoming") return byBatch.filter((s) => !s.isEnded && s.status !== "cancelled");
    if (tab === "past") return byBatch.filter((s) => s.isEnded || s.status === "cancelled");
    return byBatch;
  }, [sessions, batchFilter, tab]);

  const navigatePeriod = (dir: -1 | 1) => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (tab === "daily") next.setDate(prev.getDate() + dir);
      else if (tab === "weekly") next.setDate(prev.getDate() + dir * 7);
      else if (tab === "monthly") next.setMonth(prev.getMonth() + dir);
      return next;
    });
  };

  const weekDays = useMemo(() => {
    const start = new Date(anchorDate);
    start.setDate(anchorDate.getDate() - anchorDate.getDay());
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [anchorDate]);

  const monthDays = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: daysInMonth }).map(
      (_, i) => new Date(year, month, i + 1)
    );
  }, [anchorDate]);

  const periodLabel = useMemo(() => {
    if (tab === "daily") {
      return anchorDate.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    if (tab === "weekly") {
      return `${weekDays[0].toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })} – ${weekDays[6].toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`;
    }
    return anchorDate.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
  }, [tab, anchorDate, weekDays]);

  const handleUpdateSession = async (opts: {
    markConducted?: boolean;
    cancel?: boolean;
  }) => {
    if (!selected) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        sessionId: selected.id,
        title: editTitle.trim(),
        topic: editTopic.trim(),
        scheduledAt: editScheduledAt ? new Date(editScheduledAt).toISOString() : undefined,
        durationMinutes: Number(editDuration),
        meetingUrl: editMeetingUrl.trim(),
        notes,
      };
      if (opts.markConducted) payload.markConducted = true;
      if (opts.cancel) payload.status = "cancelled";

      const res = await fetch("/api/teacher/schedule", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSelected(null);
        toast.success(
          opts.cancel
            ? "Class session cancelled."
            : opts.markConducted
            ? "Session marked as conducted."
            : "Session updated successfully."
        );
        load();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Failed to update session.");
      }
    } catch {
      toast.error("Network error updating session.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatchId || !newTitle.trim() || !newScheduledAt) return;
    setCreating(true);
    try {
      const res = await fetch("/api/teacher/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: newBatchId,
          title: newTitle.trim(),
          topic: newTopic.trim(),
          scheduledAt: new Date(newScheduledAt).toISOString(),
          durationMinutes: Number(newDuration),
          meetingUrl: newMeetingUrl.trim(),
        }),
      });
      if (res.ok) {
        setShowCreate(false);
        setNewTitle("");
        setNewTopic("");
        setNewScheduledAt("");
        setNewMeetingUrl("");
        toast.success("New class session scheduled.");
        load();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Failed to schedule class session.");
      }
    } catch {
      toast.error("Network error scheduling class session.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">My Schedule</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage class sessions across all your assigned batches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 w-fit">
            {(["upcoming", "past", "daily", "weekly", "monthly"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTab(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  tab === mode ? "bg-[#2458CC] text-white" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          {batches.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Schedule Class
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <select
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white w-full sm:w-72"
        >
          <option value="All">All Assigned Batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        {(tab === "daily" || tab === "weekly" || tab === "monthly") && (
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <button
              type="button"
              onClick={() => navigatePeriod(-1)}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-[#09265D] min-w-36 text-center">
              {periodLabel}
            </span>
            <button
              type="button"
              onClick={() => navigatePeriod(1)}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(new Date())}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#2458CC] cursor-pointer"
            >
              Today
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : tab === "daily" ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          {filtered.filter((s) => isSameDay(new Date(s.scheduledAt), anchorDate)).length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No classes scheduled for {periodLabel}.
            </p>
          ) : (
            filtered
              .filter((s) => isSameDay(new Date(s.scheduledAt), anchorDate))
              .map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#2458CC]">
                        {new Date(s.scheduledAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        ({s.durationMinutes} min)
                      </span>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-sm font-bold text-[#09265D]">{s.title}</p>
                    <p className="text-slate-500">
                      {s.courseTitle} • {s.batchName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.isEnded && s.status !== "cancelled" && (
                      <Link
                        href={`/teacher/batches/${s.batchId}/attendance/${s.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        Attendance
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => openSessionModal(s)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Manage
                    </button>
                  </div>
                </div>
              ))
          )}
        </div>
      ) : tab === "weekly" ? (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const daySessions = filtered.filter((s) =>
              isSameDay(new Date(s.scheduledAt), day)
            );
            const isToday = isSameDay(day, new Date());
            return (
              <div
                key={day.toISOString()}
                className={`bg-white rounded-xl border p-3 space-y-2 min-h-32 ${
                  isToday ? "border-[#2458CC]/60 ring-1 ring-[#2458CC]/15" : "border-slate-200/80"
                }`}
              >
                <p className="text-xs font-bold text-[#09265D] border-b border-slate-100 pb-1">
                  {day.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}
                </p>
                {daySessions.length === 0 ? (
                  <p className="text-[11px] text-slate-400">No classes</p>
                ) : (
                  daySessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => openSessionModal(s)}
                      className={`w-full text-left p-2 rounded-lg text-[11px] space-y-1 cursor-pointer ${
                        s.status === "cancelled" ? "bg-red-50" : "bg-[#F2F6FF]"
                      }`}
                    >
                      <p className="font-bold text-[#09265D] truncate">{s.title}</p>
                      <p className="text-[#2458CC]">
                        {new Date(s.scheduledAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <StatusBadge status={s.status} />
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : tab === "monthly" ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {monthDays.map((day) => {
            const daySessions = filtered.filter((s) =>
              isSameDay(new Date(s.scheduledAt), day)
            );
            const isToday = isSameDay(day, new Date());
            return (
              <div
                key={day.toISOString()}
                className={`bg-white rounded-xl border p-2.5 min-h-24 space-y-1.5 ${
                  isToday ? "border-[#2458CC]/60 ring-1 ring-[#2458CC]/15" : "border-slate-200/80"
                }`}
              >
                <p className="text-[11px] font-bold text-slate-500">{day.getDate()}</p>
                {daySessions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => openSessionModal(s)}
                    className={`w-full text-left px-2 py-1 rounded text-[10px] font-semibold truncate cursor-pointer ${
                      s.status === "cancelled"
                        ? "bg-red-50 text-red-700 line-through"
                        : "bg-[#F2F6FF] text-[#09265D]"
                    }`}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-500">
          No sessions found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#2458CC]">{s.courseTitle}</span>
                  <span className="text-slate-500">• {s.batchName}</span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="text-sm font-bold text-[#09265D]">{s.title}</p>
                <p className="text-slate-500 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                    {new Date(s.scheduledAt).toLocaleDateString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                    {new Date(s.scheduledAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    ({s.durationMinutes} mins)
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {s.meetingUrl && s.status !== "cancelled" && s.status !== "completed" && (
                  <a
                    href={s.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-[#09265D] hover:bg-slate-50"
                  >
                    <Video className="w-3.5 h-3.5 text-[#2458CC]" />
                    Join <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {s.isEnded && s.status !== "cancelled" && (
                  <Link
                    href={`/teacher/batches/${s.batchId}/attendance/${s.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    Attendance
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => openSessionModal(s)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Manage
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Manage / Reschedule / Cancel Session Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-5 space-y-4 shadow-xl text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="font-bold text-[#2458CC]">{selected.courseTitle}</p>
                <h3 className="text-sm font-bold text-[#09265D]">{selected.title}</h3>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Session Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Topic</label>
                <input
                  type="text"
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Date & Time (Reschedule)
                </label>
                <input
                  type="datetime-local"
                  value={editScheduledAt}
                  onChange={(e) => setEditScheduledAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Duration (mins)
                </label>
                <input
                  type="number"
                  min={15}
                  max={360}
                  value={editDuration}
                  onChange={(e) => setEditDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Meeting Link</label>
                <input
                  type="url"
                  value={editMeetingUrl}
                  onChange={(e) => setEditMeetingUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">
                  Class Notes / Session Summary
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add topics covered or homework notes..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100">
              {selected.status !== "cancelled" && selected.status !== "completed" ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateSession({ cancel: true })}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Cancel Class
                </button>
              ) : (
                <span />
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateSession({})}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold text-[#09265D] cursor-pointer"
                >
                  Save Changes
                </button>
                {selected.status !== "completed" && selected.status !== "cancelled" && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleUpdateSession({ markConducted: true })}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Conducted
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create New Class Session Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSession}
            className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#09265D]">Schedule New Class Session</h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Batch</label>
                <select
                  value={newBatchId}
                  onChange={(e) => setNewBatchId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Session Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Lesson 4: Past Tense Practice"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Topic (Optional)</label>
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="Key grammar or speaking focus"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={newScheduledAt}
                    onChange={(e) => setNewScheduledAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Duration (mins)</label>
                  <input
                    type="number"
                    min={15}
                    max={360}
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Meeting Link (Optional — defaults to batch link)
                </label>
                <input
                  type="url"
                  value={newMeetingUrl}
                  onChange={(e) => setNewMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold disabled:opacity-50 cursor-pointer"
              >
                {creating ? "Scheduling…" : "Create Session"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
