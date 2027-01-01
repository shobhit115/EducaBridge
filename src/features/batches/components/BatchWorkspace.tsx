"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  IndianRupee,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
  Users,
  Video,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { toast } from "@/lib/toast";

export interface WorkspaceSession {
  id: string;
  sessionNumber: number;
  title: string;
  topic?: string;
  scheduledAt: string;
  endTime: string;
  durationMinutes: number;
  meetingUrl: string;
  status: string;
  attendanceStatus: string;
  attendanceCount?: number;
}

export interface WorkspaceStudent {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  enrolledAt: string;
  attendancePercent?: number | null;
}

export interface WorkspaceBatch {
  id: string;
  courseId?: string | null;
  courseTitle: string;
  courseStatus?: "draft" | "published" | "archived";
  batchName: string;
  batchCode: string;
  startDate: string | null;
  endDate: string | null;
  schedule: string;
  classTimings: string;
  timezone: string;
  teacherId?: string | null;
  teacherName: string;
  capacity: number;
  price?: number | null;
  meetingLink: string | null;
  status: string;
}

interface BatchWorkspaceProps {
  role: "admin" | "teacher";
  batch: WorkspaceBatch;
  sessions: WorkspaceSession[];
  students: WorkspaceStudent[];
  teachers?: { id: string; fullName: string; email: string }[];
  backHref: string;
  backLabel: string;
  onRefresh: () => void;
}

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function BatchWorkspace({
  role,
  batch,
  sessions,
  students,
  teachers = [],
  backHref,
  backLabel,
  onRefresh,
}: BatchWorkspaceProps) {
  const isAdmin = role === "admin";
  const canOpenEnrolment = (batch.courseStatus ?? "draft") === "published";

  const [studentSearch, setStudentSearch] = useState("");
  const [sessionView, setSessionView] = useState<"calendar" | "list">("calendar");

  const defaultFocusDate = useMemo(() => {
    const firstActive =
      sessions.find((s) => s.status === "scheduled" || s.status === "live") ?? sessions[0];
    if (firstActive) return new Date(firstActive.scheduledAt);
    if (batch.startDate) return new Date(batch.startDate);
    return new Date();
  }, [sessions, batch.startDate]);

  const [calMonth, setCalMonth] = useState<Date>(
    () => new Date(defaultFocusDate.getFullYear(), defaultFocusDate.getMonth(), 1)
  );
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(() => {
    const firstActive =
      sessions.find((s) => s.status === "scheduled" || s.status === "live") ?? sessions[0];
    return firstActive ? toLocalDateKey(firstActive.scheduledAt) : null;
  });

  // Inline Edit Controls (Admin only: teacher, status, capacity, name)
  const [showAdminEdit, setShowAdminEdit] = useState(false);
  const [editName, setEditName] = useState(batch.batchName);
  const [editCapacity, setEditCapacity] = useState(String(batch.capacity));
  const [editTeacherId, setEditTeacherId] = useState(batch.teacherId || "");
  const [editStatus, setEditStatus] = useState(batch.status);

  // Meeting link inline editor (both Admin & assigned Teacher)
  const [editingLink, setEditingLink] = useState(false);
  const [linkDraft, setLinkDraft] = useState(batch.meetingLink || "");
  const [copiedLink, setCopiedLink] = useState(false);

  // Extra class modal
  const [showExtra, setShowExtra] = useState(false);
  const [extraTitle, setExtraTitle] = useState("");
  const [extraAt, setExtraAt] = useState("");
  const [extraDur, setExtraDur] = useState(60);

  // Reschedule modal
  const [editingSess, setEditingSess] = useState<WorkspaceSession | null>(null);
  const [reschedTitle, setReschedTitle] = useState("");
  const [reschedAt, setReschedAt] = useState("");

  const [saving, setSaving] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const sessionApiBase = isAdmin ? "/api/admin/sessions" : "/api/teacher/sessions";
  const batchApiUrl = isAdmin
    ? `/api/admin/batches/${batch.id}`
    : `/api/teacher/batches/${batch.id}`;

  // Derived end date from the last non-cancelled session
  const lastSessionEndDate = useMemo(() => {
    const active = sessions.filter((s) => s.status !== "cancelled");
    const last = active[active.length - 1] ?? sessions[sessions.length - 1];
    if (last) return toLocalDateKey(last.scheduledAt);
    return batch.endDate ? batch.endDate.slice(0, 10) : null;
  }, [sessions, batch.endDate]);

  const completedCount = sessions.filter((s) => s.status === "completed").length;
  const cancelledCount = sessions.filter((s) => s.status === "cancelled").length;
  const upcomingCount = sessions.filter(
    (s) => s.status === "scheduled" || s.status === "live"
  ).length;
  const nonCancelled = sessions.length - cancelledCount;
  const progressPercent = nonCancelled > 0 ? Math.round((completedCount / nonCancelled) * 100) : 0;
  const fillPercent =
    batch.capacity > 0 ? Math.min(100, Math.round((students.length / batch.capacity) * 100)) : 0;

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, WorkspaceSession[]>();
    for (const s of sessions) {
      const key = toLocalDateKey(s.scheduledAt);
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    return map;
  }, [sessions]);

  const calendarCells = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({ key: string; day: number } | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ key, day: d });
    }
    return cells;
  }, [calMonth]);

  const selectedDaySessions = useMemo(
    () => (selectedDayKey ? sessionsByDay.get(selectedDayKey) ?? [] : []),
    [selectedDayKey, sessionsByDay]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const patchBatch = async (payload: Record<string, unknown>, successMsg: string) => {
    setSaving(true);
    try {
      const res = await fetch(batchApiUrl, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success(successMsg);
        setNowMs(Date.now());
        onRefresh();
        return true;
      }
      const json = await res.json().catch(() => ({}));
      toast.error(json.error || "Failed to update batch.");
      return false;
    } catch {
      toast.error("Network error while updating batch.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAdminEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await patchBatch(
      {
        batchName: editName.trim(),
        capacity: Number(editCapacity),
        teacherId: editTeacherId || null,
        status: editStatus,
      },
      "Batch details updated."
    );
    if (ok) setShowAdminEdit(false);
  };

  const handleSaveMeetingLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await patchBatch(
      { meetingLink: linkDraft.trim() || null },
      "Meeting link updated for this batch and upcoming sessions."
    );
    if (ok) setEditingLink(false);
  };

  const handleCopyMeetingLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast.success("Meeting link copied.");
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      toast.error("Could not copy link.");
    }
  };

  const handleAddExtra = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(sessionApiBase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: batch.id,
          title: extraTitle.trim(),
          scheduledAt: new Date(extraAt).toISOString(),
          durationMinutes: Number(extraDur),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to add extra class.");
      } else {
        setShowExtra(false);
        setExtraTitle("");
        const addedDay = extraAt.slice(0, 10);
        setExtraAt("");
        if (addedDay) setSelectedDayKey(addedDay);
        toast.success("Extra class added to batch schedule.");
        onRefresh();
      }
    } catch {
      toast.error("Network error adding extra class.");
    } finally {
      setSaving(false);
    }
  };

  const handleRescheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSess) return;
    setSaving(true);
    try {
      const res = await fetch(sessionApiBase, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: editingSess.id,
          title: reschedTitle.trim(),
          scheduledAt: new Date(reschedAt).toISOString(),
        }),
      });
      if (res.ok) {
        setEditingSess(null);
        toast.success("Session rescheduled and students notified.");
        onRefresh();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Failed to reschedule session.");
      }
    } catch {
      toast.error("Network error rescheduling session.");
    } finally {
      setSaving(false);
    }
  };

  const handleSessionStatus = async (sessionId: string, status: "completed" | "scheduled" | "cancelled") => {
    setSaving(true);
    try {
      const res = await fetch(sessionApiBase, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, status }),
      });
      if (res.ok) {
        toast.success(
          status === "completed"
            ? "Session marked as Done."
            : status === "scheduled"
            ? "Session marked as Pending."
            : "Session cancelled."
        );
        onRefresh();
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

  const renderSessionCard = (s: WorkspaceSession) => {
    const startDt = new Date(s.scheduledAt);
    const endDt = new Date(s.endTime);
    const hasPassed = startDt.getTime() <= nowMs;
    const isCompleted = s.status === "completed";
    const isCancelled = s.status === "cancelled";

    return (
      <div
        key={s.id}
        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2.5 text-xs"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-extrabold text-[#09265D] leading-snug">
              <span className="text-[#2458CC] mr-1">#{s.sessionNumber}</span>
              {s.title}
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {startDt.toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}{" "}
              ·{" "}
              {startDt.toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
              })}{" "}
              –{" "}
              {endDt.toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
              })}{" "}
              ({s.durationMinutes}m)
            </p>
          </div>
          <StatusBadge
            status={isCompleted ? "completed" : isCancelled ? "cancelled" : hasPassed ? "pending" : "scheduled"}
            label={isCompleted ? "Done" : isCancelled ? "Cancelled" : hasPassed ? "Pending" : "Scheduled"}
          />
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            {s.meetingUrl && !isCancelled && (
              <a
                href={s.meetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#2458CC] hover:underline"
              >
                <Video className="w-3 h-3" />
                Join
              </a>
            )}
            <span>
              {s.attendanceStatus === "submitted"
                ? `Attendance: Done${s.attendanceCount !== undefined ? ` (${s.attendanceCount})` : ""}`
                : "Attendance: Pending"}
            </span>
          </div>

          {!isCancelled && (
            <div className="flex flex-wrap items-center gap-1.5">
              {/* After date has passed: Mark as Done / Mark Pending */}
              {hasPassed && !isCompleted && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSessionStatus(s.id, "completed")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3 h-3" />
                  Mark Done
                </button>
              )}
              {hasPassed && isCompleted && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSessionStatus(s.id, "scheduled")}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3 h-3" />
                  Pending
                </button>
              )}

              {/* Teacher: Direct Attendance link right from the session */}
              {!isAdmin && (
                <Link
                  href={`/teacher/batches/${batch.id}/attendance/${s.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-[11px] font-bold"
                >
                  <ClipboardCheck className="w-3 h-3" />
                  {s.attendanceStatus === "submitted" ? "Edit Attendance" : "Attendance"}
                </Link>
              )}

              {!isCompleted && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSess(s);
                      setReschedTitle(s.title);
                      setReschedAt(s.scheduledAt.slice(0, 16));
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                    title="Reschedule / Edit"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSessionStatus(s.id, "cancelled")}
                    className="p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 cursor-pointer"
                    title="Cancel Class"
                  >
                    <Ban className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Back + Explicit Batch Code */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#09265D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {backLabel}
        </Link>

        <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-[#F2F6FF] text-[#2458CC] border border-[#2458CC]/15">
          Batch Code: {batch.batchCode}
        </span>
      </div>

      <PageHeader
        title={batch.batchName}
        description={`${batch.courseTitle} · ${batch.schedule} (${batch.classTimings}, ${batch.timezone})`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditName(batch.batchName);
                  setEditCapacity(String(batch.capacity));
                  setEditTeacherId(batch.teacherId || "");
                  setEditStatus(batch.status);
                  setShowAdminEdit(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#09265D] text-xs font-bold cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Batch
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowExtra(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Extra Class
            </button>
          </div>
        }
      />

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard label="Total Sessions" value={sessions.length} icon={Calendar} />
        <StatCard label="Done" value={completedCount} icon={CheckCircle2} />
        <StatCard label="Upcoming" value={upcomingCount} icon={Clock} />
        <StatCard
          label="Enrolled Seats"
          value={`${students.length}/${batch.capacity}`}
          icon={Users}
        />
        <StatCard label="Progress" value={`${progressPercent}%`} icon={CheckCircle2} />
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* LEFT MAIN: Overview + Meeting Link + Registered Students */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 shadow-2xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-[11px] font-bold text-slate-500 uppercase">Batch Duration</p>
                <p className="font-bold text-[#09265D] mt-0.5">
                  {batch.startDate ? batch.startDate.slice(0, 10) : "—"} →{" "}
                  {lastSessionEndDate || "—"}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">Ends on last scheduled session</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-[11px] font-bold text-slate-500 uppercase">Weekly Timing</p>
                <p className="font-bold text-[#09265D] mt-0.5">{batch.schedule}</p>
                <p className="text-[11px] text-slate-500">{batch.classTimings}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                  {isAdmin ? (
                    <>
                      <IndianRupee className="w-3 h-3 text-[#2458CC]" /> Course Fee
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3 h-3 text-[#2458CC]" /> Status
                    </>
                  )}
                </p>
                <div className="font-bold text-[#09265D] mt-0.5">
                  {isAdmin ? (
                    batch.price !== null && batch.price !== undefined
                      ? `₹${batch.price.toLocaleString("en-IN")}`
                      : "Fixed by course"
                  ) : (
                    <StatusBadge status={batch.status} />
                  )}
                </div>
              </div>
            </div>

            {/* Live Class Meeting Link Card */}
            <div className="rounded-2xl bg-[#F2F6FF] border border-[#2458CC]/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#09265D]">
                  <Video className="w-4 h-4 text-[#2458CC]" />
                  <span>Live Classroom Meeting Link</span>
                </div>
                {!editingLink && (
                  <button
                    type="button"
                    onClick={() => {
                      setLinkDraft(batch.meetingLink || "");
                      setEditingLink(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#2458CC]/25 text-[#2458CC] text-xs font-bold hover:bg-[#E3ECFF] cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    {batch.meetingLink ? "Edit Link" : "Add Link"}
                  </button>
                )}
              </div>

              {editingLink ? (
                <form onSubmit={handleSaveMeetingLink} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={linkDraft}
                    onChange={(e) => setLinkDraft(e.target.value)}
                    placeholder="https://meet.google.com/xxx-xxxx-xxx"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {saving ? "Saving…" : "Save Link"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingLink(false)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : batch.meetingLink ? (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
                  <a
                    href={batch.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs sm:text-sm font-semibold text-[#2458CC] hover:underline truncate max-w-md"
                  >
                    {batch.meetingLink}
                  </a>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyMeetingLink(batch.meetingLink!)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {copiedLink ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedLink ? "Copied" : "Copy"}
                    </button>
                    <a
                      href={batch.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#09265D] hover:bg-[#2458CC] text-white text-xs font-bold"
                    >
                      Open
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  No meeting link added yet. Add a Google Meet / Zoom link so students and teachers can join live classes.
                </p>
              )}
            </div>

            {/* Assigned Teacher & Status (Editable for Admin; Read-only for Teacher) */}
            {isAdmin ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label htmlFor="detail-teacher" className="block text-xs font-bold text-slate-700">
                    Assigned Teacher
                  </label>
                  <select
                    id="detail-teacher"
                    value={batch.teacherId || ""}
                    disabled={saving}
                    onChange={(e) =>
                      void patchBatch(
                        { teacherId: e.target.value || null },
                        "Assigned teacher updated."
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                  >
                    <option value="">Unassigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="detail-status" className="block text-xs font-bold text-slate-700">
                    Batch Status
                  </label>
                  <select
                    id="detail-status"
                    value={batch.status}
                    disabled={saving}
                    onChange={(e) =>
                      void patchBatch({ status: e.target.value }, "Batch status updated.")
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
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
                  {!canOpenEnrolment && (
                    <p className="text-[11px] font-semibold text-amber-700">
                      Publish the parent course first to open this batch for enrolment.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <UserCheck className="w-4 h-4 text-[#2458CC]" />
                  Assigned Teacher: <strong className="text-[#09265D]">{batch.teacherName}</strong>
                </span>
                <span className="text-[11px] text-slate-400">
                  Contact admin to change teacher or batch status.
                </span>
              </div>
            )}
          </div>

          {/* Registered Students (Main Area) */}
          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#09265D] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#2458CC]" />
                    Registered Students ({students.length}/{batch.capacity})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {Math.max(0, batch.capacity - students.length)} seats remaining in this cohort.
                  </p>
                </div>

                {students.length > 0 && (
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search by name, email, phone…"
                      aria-label="Search registered students"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25"
                    />
                  </div>
                )}
              </div>

              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#2458CC] rounded-full transition-[width] duration-300"
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
            </div>

            {students.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-1.5">
                <p className="text-sm font-bold text-[#09265D]">No students registered yet</p>
                <p className="text-xs text-slate-500">
                  Students who enroll in this batch will appear here with their contact details.
                </p>
              </div>
            ) : filteredStudents.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No matching students.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Phone</th>
                      {!isAdmin && <th className="py-3 px-4">Attendance</th>}
                      <th className="py-3 px-4 text-right">Enrolled On</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((stu) => (
                      <tr key={stu.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-bold text-[#09265D]">{stu.fullName}</td>
                        <td className="py-3 px-4 text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {stu.email}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {stu.phone ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {stu.phone}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        {!isAdmin && (
                          <td className="py-3 px-4 font-bold text-[#09265D] whitespace-nowrap">
                            {stu.attendancePercent !== null && stu.attendancePercent !== undefined
                              ? `${stu.attendancePercent}%`
                              : "—"}
                          </td>
                        )}
                        <td className="py-3 px-4 text-right text-slate-500 whitespace-nowrap">
                          {new Date(stu.enrolledAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR: Class Sessions Calendar */}
        <aside className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-2xs space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#09265D] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#2458CC]" />
              Class Sessions ({sessions.length})
            </h2>
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg">
              {(["calendar", "list"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSessionView(v)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold capitalize cursor-pointer ${
                    sessionView === v ? "bg-white text-[#09265D] shadow-2xs" : "text-slate-500"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {sessionView === "calendar" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() =>
                    setCalMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                  }
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-extrabold text-[#09265D]">
                  {calMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() =>
                    setCalMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                  }
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <div key={`empty-${idx}`} className="h-9" />;
                  const daySessions = sessionsByDay.get(cell.key) ?? [];
                  const hasSessions = daySessions.length > 0;
                  const isSelected = selectedDayKey === cell.key;
                  const hasCancelled = daySessions.some((s) => s.status === "cancelled");
                  const allDone = hasSessions && daySessions.every((s) => s.status === "completed");
                  const hasPendingPast = daySessions.some(
                    (s) =>
                      s.status === "scheduled" &&
                      new Date(s.scheduledAt).getTime() <= nowMs
                  );

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={() => setSelectedDayKey(cell.key)}
                      className={`h-9 rounded-lg text-xs font-bold flex flex-col items-center justify-center relative transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#2458CC] text-white shadow-sm"
                          : hasSessions
                          ? "bg-[#F2F6FF] text-[#09265D] hover:bg-[#E3ECFF]"
                          : "text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <span>{cell.day}</span>
                      {hasSessions && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                            isSelected
                              ? "bg-white"
                              : hasCancelled
                              ? "bg-red-500"
                              : allDone
                              ? "bg-emerald-500"
                              : hasPendingPast
                              ? "bg-amber-500"
                              : "bg-[#2458CC]"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Tiny Color Legend */}
              <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#2458CC]" /> Upcoming
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> Pending
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Done
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500" /> Cancelled
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {selectedDayKey
                    ? new Date(`${selectedDayKey}T00:00:00`).toLocaleDateString("en-IN", {
                        weekday: "long",
                        day: "numeric",
                        month: "short",
                      })
                    : "Select a day"}
                </p>

                {selectedDaySessions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    No class scheduled on this date.
                  </p>
                ) : (
                  <div className="space-y-2">{selectedDaySessions.map(renderSessionCard)}</div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto -mx-1 px-1">
              {sessions.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No class sessions scheduled yet.
                </p>
              ) : (
                sessions.map(renderSessionCard)
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Admin Edit Batch Modal */}
      {isAdmin && showAdminEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAdminEdit}
            className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-[#09265D]">Edit Batch</h3>
                <p className="text-[11px] font-mono text-[#2458CC]">
                  Batch Code: {batch.batchCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminEdit(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Batch Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Max Capacity *</label>
                  <input
                    type="number"
                    min={Math.max(1, students.length)}
                    required
                    value={editCapacity}
                    onChange={(e) => setEditCapacity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Batch Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="open" disabled={!canOpenEnrolment}>
                      Open {!canOpenEnrolment ? "(Publish course)" : ""}
                    </option>
                    <option value="ongoing">Ongoing</option>
                    <option value="full">Full</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Assigned Teacher</label>
                <select
                  value={editTeacherId}
                  onChange={(e) => setEditTeacherId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="">Unassigned</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAdminEdit(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#2458CC] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Extra Class Modal */}
      {showExtra && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddExtra}
            className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-[#09265D]">Add Extra Class</h3>
              <button type="button" onClick={() => setShowExtra(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={extraTitle}
              onChange={(e) => setExtraTitle(e.target.value)}
              placeholder="Session title..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="datetime-local"
              required
              value={extraAt}
              onChange={(e) => setExtraAt(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="number"
              min={15}
              max={360}
              value={extraDur}
              onChange={(e) => setExtraDur(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExtra(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-1.5 rounded-xl bg-[#2458CC] text-white font-bold cursor-pointer"
              >
                Add Class
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Session Modal */}
      {editingSess && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRescheduleSession}
            className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-[#09265D]">
                Reschedule Session #{editingSess.sessionNumber}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSess(null)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={reschedTitle}
              onChange={(e) => setReschedTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="datetime-local"
              required
              value={reschedAt}
              onChange={(e) => setReschedAt(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSess(null)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-1.5 rounded-xl bg-[#2458CC] text-white font-bold cursor-pointer"
              >
                Save &amp; Notify
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
