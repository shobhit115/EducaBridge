"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Layers,
  Users,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Clock,
  Activity,
  ArrowRight,
  Loader2,
} from "lucide-react";
import type { TeacherDashboardPayload } from "@/features/teacher/types/teacher.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function TeacherDashboardPage() {
  const [data, setData] = useState<TeacherDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/teacher/dashboard");
        if (res.ok) {
          setData(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading || !data) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  const todayStr = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const statCards = [
    { label: "Assigned Batches", value: data.stats.assignedBatches, icon: Layers },
    { label: "Total Assigned Students", value: data.stats.totalAssignedStudents, icon: Users },
    { label: "Upcoming Classes", value: data.stats.upcomingClasses, icon: Calendar },
    { label: "Classes Conducted", value: data.stats.classesConducted, icon: CheckCircle2 },
    { label: "Attendance Pending", value: data.stats.attendancePending, icon: ClipboardCheck },
    { label: "Assignments to Review", value: data.stats.pendingAssignmentsToReview, icon: FileText },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#09265D] text-white flex items-center justify-center text-lg font-bold uppercase shrink-0">
            {data.profile.firstName.charAt(0) || "T"}
          </div>
          <div>
            <p className="text-xs font-semibold text-[#2458CC]">{todayStr}</p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">
              {getGreeting()}, {data.profile.firstName}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Here is your teaching schedule, assigned cohorts, and pending attendance.
            </p>
          </div>
        </div>
        <Link
          href="/teacher/attendance"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold shrink-0"
        >
          <ClipboardCheck className="w-4 h-4" />
          Manage Attendance
        </Link>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs flex items-start justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 truncate">{label}</p>
              <p className="text-xl sm:text-2xl font-bold text-[#09265D]">{value}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>

      {/* Attendance Reminders */}
      {data.pendingAttendanceSessions.length > 0 && (
        <section className="bg-white rounded-2xl border border-amber-200 p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#09265D]">Attendance Reminders</h2>
              <p className="text-xs text-slate-500">
                Completed sessions awaiting attendance submission
              </p>
            </div>
            <Link href="/teacher/attendance" className="text-xs font-semibold text-[#2458CC]">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.pendingAttendanceSessions.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#09265D]">
                    {s.courseTitle} — {s.batchName}
                  </p>
                  <p className="text-slate-600">
                    {s.title} • {new Date(s.scheduledAt).toLocaleString()} • {s.enrolledCount} students
                  </p>
                </div>
                <Link
                  href={`/teacher/batches/${s.batchId}/attendance/${s.id}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold shrink-0"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Mark Attendance
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule & Upcoming */}
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#09265D]">Today&apos;s Schedule</h2>
              <Link
                href="/teacher/schedule"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2458CC]"
              >
                Full Schedule <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {data.todaySchedule.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No classes scheduled for today.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.todaySchedule.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-bold text-[#09265D]">
                        {s.courseTitle} • {s.batchName}
                      </p>
                      <p className="text-slate-500 flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                        {new Date(s.scheduledAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        ({s.durationMinutes} mins) • {s.enrolledCount} students
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={s.status} />
                      <Link
                        href={`/teacher/batches/${s.batchId}`}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-[#09265D] hover:bg-slate-50"
                      >
                        View Batch
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-[#09265D]">Upcoming Classes</h2>
            {data.upcomingClasses.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No upcoming classes scheduled.</p>
            ) : (
              <div className="space-y-2.5">
                {data.upcomingClasses.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-xl bg-[#F5F6F8] flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#09265D]">{s.title}</p>
                      <p className="text-slate-500">
                        {s.courseTitle} • {s.batchName} •{" "}
                        {new Date(s.scheduledAt).toLocaleString()}
                      </p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Recent Activity */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#09265D]">Recent Activity</h2>
            <Activity className="w-4 h-4 text-[#2458CC]" />
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No recent activity recorded.</p>
          ) : (
            <div className="space-y-3">
              {data.recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="pb-2.5 border-b border-slate-100 last:border-none last:pb-0 text-xs"
                >
                  <p className="font-semibold text-[#09265D]">
                    {act.action.replace(/\./g, " • ").replace(/_/g, " ")}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(act.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
