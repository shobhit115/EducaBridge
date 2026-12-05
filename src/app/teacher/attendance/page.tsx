"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ClipboardCheck, CheckCircle2, Clock, BarChart3, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

interface AttendanceSessionRow {
  id: string;
  batchId: string;
  batchName: string;
  batchCode: string;
  courseTitle: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  timezone: string;
  enrolledCount: number;
  attendanceStatus: "pending" | "submitted";
}

export default function TeacherAttendanceDashboardPage() {
  const [stats, setStats] = useState({
    sessionsConducted: 0,
    attendanceCompleted: 0,
    attendancePending: 0,
    averageAttendancePercent: null as number | null,
  });
  const [sessions, setSessions] = useState<AttendanceSessionRow[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "submitted">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/teacher/attendance");
        if (res.ok) {
          const data = await res.json();
          if (data.stats) setStats(data.stats);
          setSessions(data.sessions || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = sessions.filter((s) =>
    filter === "all" ? true : s.attendanceStatus === filter
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">Attendance Management</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Submit and review student attendance for conducted class sessions.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Sessions Conducted", val: stats.sessionsConducted, icon: ClipboardCheck },
          { label: "Attendance Completed", val: stats.attendanceCompleted, icon: CheckCircle2 },
          { label: "Attendance Pending", val: stats.attendancePending, icon: Clock },
          {
            label: "Average Attendance",
            val: stats.averageAttendancePercent !== null ? `${stats.averageAttendancePercent}%` : "—",
            icon: BarChart3,
          },
        ].map(({ label, val, icon: Icon }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs flex items-start justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="text-xl sm:text-2xl font-bold text-[#09265D] mt-1">{val}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        {(["all", "pending", "submitted"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
              filter === tab
                ? "bg-[#2458CC] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-500">
          No conducted sessions found for this filter.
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
                  <StatusBadge
                    status={s.attendanceStatus === "submitted" ? "active" : "pending"}
                    label={s.attendanceStatus === "submitted" ? "Submitted" : "Pending"}
                  />
                </div>
                <p className="text-sm font-bold text-[#09265D]">{s.title}</p>
                <p className="text-slate-500">
                  {new Date(s.scheduledAt).toLocaleString()} ({s.durationMinutes} mins •{" "}
                  {s.timezone}) • {s.enrolledCount} students
                </p>
              </div>
              <Link
                href={`/teacher/batches/${s.batchId}/attendance/${s.id}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold shrink-0"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                {s.attendanceStatus === "submitted" ? "View / Correct" : "Mark Attendance"}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
