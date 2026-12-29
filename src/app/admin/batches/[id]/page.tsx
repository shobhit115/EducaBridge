"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Users,
  Ban,
  Loader2,
  AlertTriangle,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { toast } from "@/lib/toast";

interface BatchDetailPayload {
  batch: {
    id: string;
    courseId: string | null;
    courseTitle: string;
    batchName: string;
    batchCode: string;
    startDate: string | null;
    endDate: string | null;
    schedule: string;
    classTimings: string;
    timezone: string;
    teacherId: string | null;
    teacher: { id: string; fullName: string; email: string } | null;
    capacity: number;
    enrolledCount: number;
    status: string;
    holidays: string[];
  };
  stats: {
    totalPlanned: number;
    completed: number;
    upcoming: number;
    cancelled: number;
    enrolledStudents: number;
    progressPercent: number;
  };
  sessions: {
    id: string;
    batchId: string;
    sessionNumber: number;
    title: string;
    topic: string;
    scheduledAt: string;
    endTime: string;
    durationMinutes: number;
    meetingUrl: string;
    status: string;
    attendanceStatus: string;
    attendanceCount: number;
  }[];
  students: {
    studentId: string;
    fullName: string;
    email: string;
    phone: string;
    enrolledAt: string;
  }[];
  teachers: { id: string; fullName: string; email: string }[];
}

export default function AdminBatchDetailPage() {
  const params = useParams<{ id: string }>();
  const batchId = params.id;

  const [data, setData] = useState<BatchDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [tab, setTab] = useState<"all" | "upcoming" | "past" | "calendar">("all");

  // Modals
  const [extendDate, setExtendDate] = useState("");
  const [showExtend, setShowExtend] = useState(false);
  const [holidayDate, setHolidayDate] = useState("");
  const [showHoliday, setShowHoliday] = useState(false);
  const [showExtra, setShowExtra] = useState(false);
  const [extraTitle, setExtraTitle] = useState("");
  const [extraAt, setExtraAt] = useState("");
  const [extraDur, setExtraDur] = useState(60);

  const [editingSess, setEditingSess] = useState<BatchDetailPayload["sessions"][number] | null>(
    null
  );
  const [reschedAt, setReschedAt] = useState("");
  const [reschedTitle, setReschedTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`);
      if (res.ok) {
        const json: BatchDetailPayload = await res.json();
        setData(json);
        if (json.batch.endDate) {
          const d = new Date(json.batch.endDate);
          d.setDate(d.getDate() + 14);
          setExtendDate(d.toISOString().slice(0, 10));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    load();
  }, [load]);

  const monthOptions = useMemo(() => {
    if (!data) return [];
    const set = new Set<string>();
    for (const s of data.sessions) {
      set.add(s.scheduledAt.slice(0, 7));
    }
    return Array.from(set).sort();
  }, [data]);

  const filteredSessions = useMemo(() => {
    if (!data) return [];
    return data.sessions.filter((s) => {
      if (tab === "upcoming" && s.status !== "scheduled" && s.status !== "live") return false;
      if (tab === "past" && s.status !== "completed" && s.status !== "cancelled") return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (monthFilter !== "all" && !s.scheduledAt.startsWith(monthFilter)) return false;
      return true;
    });
  }, [data, tab, statusFilter, monthFilter]);

  const handleTeacherChange = async (newTeacherId: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teacherId: newTeacherId || null }),
      });
      if (res.ok) {
        toast.success("Assigned teacher updated.");
        load();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Failed to update assigned teacher.");
      }
    } catch {
      toast.error("Network error updating teacher.");
    } finally {
      setSaving(false);
    }
  };

  const handleExtend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "extend", newEndDate: extendDate }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to extend batch.");
      } else {
        setShowExtend(false);
        toast.success(`Batch extended — ${json.sessionsAdded} new session(s) generated.`);
        load();
      }
    } catch {
      toast.error("Network error extending batch.");
    } finally {
      setSaving(false);
    }
  };

  const handleMarkHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_holiday", date: holidayDate }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to mark holiday.");
      } else {
        setShowHoliday(false);
        setHolidayDate("");
        toast.success(`Holiday marked (${json.cancelledSessions} scheduled session(s) cancelled).`);
        load();
      }
    } catch {
      toast.error("Network error marking holiday.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddExtra = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId,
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
        setExtraAt("");
        toast.success("Extra class added to batch schedule.");
        load();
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
      const res = await fetch("/api/admin/sessions", {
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
        toast.success("Session rescheduled and enrolled students notified.");
        load();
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

  const handleCancelSession = async (sessionId: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/sessions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, status: "cancelled" }),
      });
      if (res.ok) {
        toast.success("Session cancelled (historical record preserved).");
        load();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Failed to cancel session.");
      }
    } catch {
      toast.error("Network error cancelling session.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  const { batch, stats, students, teachers } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs">
        <Link
          href="/admin/batches"
          className="inline-flex items-center gap-1 font-semibold text-[#2458CC] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Batches
        </Link>
      </div>

      <PageHeader
        title={`${batch.batchName} (${batch.batchCode})`}
        description={`${batch.courseTitle} · ${batch.schedule} (${batch.classTimings}, ${batch.timezone})`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowExtra(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Extra Class
            </button>
            <button
              type="button"
              onClick={() => setShowExtend(true)}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#09265D] hover:bg-slate-50 cursor-pointer"
            >
              Extend End Date
            </button>
            <button
              type="button"
              onClick={() => setShowHoliday(true)}
              className="px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              Mark Holiday
            </button>
          </div>
        }
      />

      {/* Batch Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Total Planned" value={stats.totalPlanned} icon={Calendar} />
        <StatCard label="Completed" value={stats.completed} icon={CheckCircle2} />
        <StatCard label="Upcoming" value={stats.upcoming} icon={Clock} />
        <StatCard label="Cancelled" value={stats.cancelled} icon={Ban} />
        <StatCard label="Enrolled" value={`${stats.enrolledStudents}/${batch.capacity}`} icon={Users} />
        <StatCard label="Progress" value={`${stats.progressPercent}%`} icon={CheckCircle2} />
      </div>

      {/* Batch Configuration & Teacher Assignment */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <p className="text-slate-500">
            <strong>Duration:</strong>{" "}
            {batch.startDate ? batch.startDate.slice(0, 10) : "—"} →{" "}
            {batch.endDate ? batch.endDate.slice(0, 10) : "—"}
          </p>
          <p className="text-slate-500">
            <strong>Holidays:</strong>{" "}
            {batch.holidays.length > 0 ? batch.holidays.join(", ") : "None"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="font-semibold text-slate-600">Assigned Teacher:</label>
          <select
            value={batch.teacherId || ""}
            disabled={saving}
            onChange={(e) => handleTeacherChange(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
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

      {/* Schedule Management */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg w-fit">
            {(["all", "upcoming", "past"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                  tab === t ? "bg-white text-[#09265D] shadow-2xs" : "text-slate-600"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="all">All Months</option>
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Session</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Attendance</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSessions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4 font-bold text-[#2458CC]">{s.sessionNumber}</td>
                  <td className="py-3 px-4 font-semibold text-[#09265D]">{s.title}</td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {new Date(s.scheduledAt).toLocaleString()} ({s.durationMinutes} min)
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {s.attendanceStatus === "submitted"
                      ? `Submitted (${s.attendanceCount})`
                      : "Pending"}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {s.status !== "completed" && s.status !== "cancelled" && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSess(s);
                              setReschedTitle(s.title);
                              setReschedAt(s.scheduledAt.slice(0, 16));
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                            title="Reschedule / Edit"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelSession(s.id)}
                            className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                            title="Cancel Class"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enrolled Students */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#09265D]">
          Enrolled Students ({students.length})
        </h2>
        {students.length === 0 ? (
          <p className="text-xs text-slate-500">No active students enrolled yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {students.map((stu) => (
              <div key={stu.studentId} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#09265D]">{stu.fullName}</p>
                  <p className="text-slate-500">{stu.email}</p>
                </div>
                <span className="text-slate-400">
                  Enrolled {new Date(stu.enrolledAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Extend Batch Modal */}
      {showExtend && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleExtend}
            className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-[#09265D]">Extend Batch End Date</h3>
              <button type="button" onClick={() => setShowExtend(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600">
              Additional sessions will be generated automatically from the current end date to the
              new end date using the batch weekly schedule.
            </p>
            <input
              type="date"
              required
              value={extendDate}
              onChange={(e) => setExtendDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExtend(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
              >
                {saving ? "Extending…" : "Extend & Generate"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mark Holiday Modal */}
      {showHoliday && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleMarkHoliday}
            className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-[#09265D]">Mark Holiday Date</h3>
              <button type="button" onClick={() => setShowHoliday(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600 flex items-start gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              Any scheduled session on this date will be marked Cancelled.
            </p>
            <input
              type="date"
              required
              value={holidayDate}
              onChange={(e) => setHolidayDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowHoliday(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-1.5 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer"
              >
                Mark Holiday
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
            className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl text-xs"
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
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <input
              type="datetime-local"
              required
              value={extraAt}
              onChange={(e) => setExtraAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <input
              type="number"
              min={15}
              max={360}
              value={extraDur}
              onChange={(e) => setExtraDur(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExtra(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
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
            className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl text-xs"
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
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <input
              type="datetime-local"
              required
              value={reschedAt}
              onChange={(e) => setReschedAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSess(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
              >
                Save & Notify
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
