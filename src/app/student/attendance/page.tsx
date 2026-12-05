"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { StudentAttendancePayload } from "@/features/student/types/student.types";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { StatusBadge } from "@/components/student/shared/StatusBadge";
import { EmptyState } from "@/components/student/shared/EmptyState";
import { DashboardSkeleton } from "@/components/student/shared/LoadingSkeleton";

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    time: d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export default function StudentAttendancePage() {
  const router = useRouter();
  const [data, setData] = useState<StudentAttendancePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [batchFilter, setBatchFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/student/attendance");
        if (res.status === 401) {
          router.replace("/signin");
          return;
        }
        if (res.ok) {
          const json: StudentAttendancePayload = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error("Failed to load student attendance:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  const filteredRecords = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.records.filter((r) => {
      if (batchFilter !== "all" && r.batchId !== batchFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.sessionTitle} ${r.topic || ""} ${r.batchName} ${r.courseTitle} ${r.teacherName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, batchFilter, statusFilter, search]);

  if (loading || !data) {
    return <DashboardSkeleton />;
  }

  const { summary, batches, records } = data;

  return (
    <div className="space-y-6">
      <StudentPageHeader
        title="My Attendance"
        description="Track your class attendance across all enrolled batches and sessions."
        actions={
          <Link
            href="/student/schedule"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#09265D] hover:bg-slate-50 transition-colors"
          >
            <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
            View Schedule
          </Link>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Overall Attendance</span>
            <span className="w-8 h-8 rounded-lg bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#09265D]">
            {summary.attendanceRate !== null ? `${summary.attendanceRate}%` : "—"}
          </p>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#2458CC] transition-all"
              style={{ width: `${summary.attendanceRate ?? 0}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            {summary.totalMarkedSessions} marked{" "}
            {summary.totalMarkedSessions === 1 ? "session" : "sessions"}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Present</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#09265D]">{summary.presentCount}</p>
          <p className="text-[11px] text-slate-500">Attended on time</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Late & Excused</span>
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#09265D]">
            {summary.lateCount + summary.excusedCount}
          </p>
          <p className="text-[11px] text-slate-500">
            {summary.lateCount} late · {summary.excusedCount} excused
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Absent</span>
            <span className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#09265D]">{summary.absentCount}</p>
          <p className="text-[11px] text-slate-500">Missed sessions</p>
        </div>
      </div>

      {/* Per-Batch Breakdown */}
      {batches.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#09265D]">Attendance by Batch</h2>
            <span className="text-xs text-slate-500">{batches.length} batches</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {batches.map((b) => (
              <button
                key={b.batchId}
                type="button"
                onClick={() =>
                  setBatchFilter((prev) => (prev === b.batchId ? "all" : b.batchId))
                }
                className={`text-left rounded-xl border p-4 transition-all ${
                  batchFilter === b.batchId
                    ? "border-[#2458CC] bg-[#F2F6FF]/60 ring-1 ring-[#2458CC]/20"
                    : "border-slate-200/80 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#2458CC] truncate">
                      {b.courseTitle}
                    </p>
                    <p className="text-sm font-bold text-[#09265D] truncate mt-0.5">
                      {b.batchName}
                    </p>
                    {b.batchCode && (
                      <p className="text-[11px] text-slate-400 font-mono">{b.batchCode}</p>
                    )}
                  </div>
                  <span className="text-base font-bold text-[#09265D] shrink-0">
                    {b.attendanceRate !== null ? `${b.attendanceRate}%` : "—"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                  <span>{b.totalMarkedSessions} marked</span>
                  <span className="text-emerald-700 font-medium">{b.presentCount} present</span>
                  {b.lateCount > 0 && (
                    <span className="text-amber-700 font-medium">{b.lateCount} late</span>
                  )}
                  {b.excusedCount > 0 && (
                    <span className="text-[#2458CC] font-medium">{b.excusedCount} excused</span>
                  )}
                  {b.absentCount > 0 && (
                    <span className="text-red-700 font-medium">{b.absentCount} absent</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Attendance Records */}
      {records.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No attendance recorded yet"
          description="Once your teacher conducts a class session and submits attendance, your session-by-session attendance records will appear here."
          action={
            <Link
              href="/student/schedule"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] text-white text-xs font-semibold hover:bg-[#1e4ab3] transition-colors"
            >
              View Upcoming Classes
            </Link>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[#09265D]">
              Session Attendance History ({filteredRecords.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search session or topic..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#2458CC] w-48"
                />
              </div>
              <select
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#2458CC]"
              >
                <option value="all">All Batches</option>
                {batches.map((b) => (
                  <option key={b.batchId} value={b.batchId}>
                    {b.batchName}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#2458CC]"
              >
                <option value="all">All Statuses</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="excused">Excused</option>
                <option value="absent">Absent</option>
              </select>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No attendance records match the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 sm:px-5">Session</th>
                    <th className="py-3 px-4">Batch & Course</th>
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Teacher</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 sm:px-5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredRecords.map((rec) => {
                    const dt = formatDateTime(rec.scheduledAt);
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4 sm:px-5">
                          <p className="font-semibold text-[#09265D]">{rec.sessionTitle}</p>
                          {rec.topic && (
                            <p className="text-[11px] text-slate-500 mt-0.5">{rec.topic}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-800">{rec.batchName}</p>
                          <p className="text-[11px] text-slate-500">{rec.courseTitle}</p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-medium text-slate-800">{dt.date}</p>
                          <p className="text-[11px] text-slate-500">
                            {dt.time} · {rec.durationMinutes} min
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                          {rec.teacherName}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={rec.status} />
                        </td>
                        <td className="py-3.5 px-4 sm:px-5 text-slate-600 max-w-xs">
                          {rec.remarks ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                              <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {rec.remarks}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
