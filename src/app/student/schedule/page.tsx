"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Video,
  ExternalLink,
  UserCheck,
  X,
  Loader2,
  ClipboardCheck,
} from "lucide-react";
import type { StudentClassSessionDTO } from "@/features/student/types/student.types";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { EmptyState } from "@/components/student/shared/EmptyState";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

type StudentCalendarView = "agenda" | "daily" | "weekly" | "monthly";

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

const ATTENDANCE_LABELS: Record<string, string> = {
  present: "Present",
  absent: "Absent",
  late: "Late",
  excused: "Excused",
  not_marked: "Not Marked",
};

export default function StudentSchedulePage() {
  const [sessions, setSessions] = useState<StudentClassSessionDTO[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [view, setView] = useState<StudentCalendarView>("agenda");
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [courseFilter, setCourseFilter] = useState("All");
  const [batchFilter, setBatchFilter] = useState("All");
  const [selectedSession, setSelectedSession] = useState<StudentClassSessionDTO | null>(null);

  useEffect(() => {
    async function load() {
      setErrorMsg(null);
      try {
        const res = await fetch("/api/student/schedule");
        if (!res.ok) {
          setErrorMsg("Unable to load your class schedule right now.");
          return;
        }
        const data = await res.json();
        setSessions(data.sessions || []);
        setCourses(data.courses || []);
        setBatches(data.batches || []);
      } catch {
        setErrorMsg("Network error loading your schedule.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      if (courseFilter !== "All" && s.courseId !== courseFilter) return false;
      if (batchFilter !== "All" && s.batchId !== batchFilter) return false;
      return true;
    });
  }, [sessions, courseFilter, batchFilter]);

  const navigatePeriod = (dir: -1 | 1) => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (view === "daily") next.setDate(prev.getDate() + dir);
      else if (view === "weekly") next.setDate(prev.getDate() + dir * 7);
      else if (view === "monthly") next.setMonth(prev.getMonth() + dir);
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
    if (view === "daily") {
      return anchorDate.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    if (view === "weekly") {
      const start = weekDays[0];
      const end = weekDays[6];
      return `${start.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })} – ${end.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`;
    }
    return anchorDate.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
  }, [view, anchorDate, weekDays]);

  const dailySessions = useMemo(() => {
    return filtered.filter((s) => isSameDay(new Date(s.scheduledAt), anchorDate));
  }, [filtered, anchorDate]);

  return (
    <div className="space-y-6">
      <StudentPageHeader
        title="My Schedule"
        description="Unified class calendar across all your active enrolled courses."
        actions={
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
            {(["agenda", "daily", "weekly", "monthly"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  view === mode
                    ? "bg-[#2458CC] text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
          >
            <option value="All">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
          >
            <option value="All">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {view !== "agenda" && (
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

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No scheduled classes"
          description="Your upcoming and past sessions across enrolled batches will appear here."
        />
      ) : (
        <>
          {/* Agenda / List View */}
          {view === "agenda" && (
            <div className="space-y-3">
              {filtered.map((s) => {
                const start = new Date(s.scheduledAt);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSession(s)}
                    className={`w-full text-left bg-white rounded-xl border p-4 hover:border-[#2458CC]/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
                      s.status === "cancelled"
                        ? "border-red-200/80 opacity-85"
                        : "border-slate-200/80"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#F2F6FF] text-[#2458CC] text-[10px] font-bold">
                          {s.courseTitle}
                        </span>
                        <span className="text-[11px] text-slate-500">{s.batchName}</span>
                        <StatusBadge status={s.status} />
                        {s.attendanceStatus && s.status !== "cancelled" && (
                          <StatusBadge
                            status={s.attendanceStatus}
                            label={`Attendance: ${
                              ATTENDANCE_LABELS[s.attendanceStatus] || s.attendanceStatus
                            }`}
                          />
                        )}
                      </div>
                      <p className="text-sm font-bold text-[#09265D]">{s.title}</p>
                      <p className="text-xs text-slate-500">
                        {start.toLocaleDateString("en-IN", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        • {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} (
                        {s.timezone}) • {s.teacherName}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#2458CC]">View Details</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Daily View */}
          {view === "daily" && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
              {dailySessions.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No classes scheduled for {periodLabel}.
                </p>
              ) : (
                dailySessions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSession(s)}
                    className="w-full text-left rounded-xl border border-slate-200/80 p-4 hover:border-[#2458CC]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#2458CC]">
                          {new Date(s.scheduledAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          ({s.durationMinutes} min)
                        </span>
                        <StatusBadge status={s.status} />
                        {s.attendanceStatus && s.status !== "cancelled" && (
                          <StatusBadge
                            status={s.attendanceStatus}
                            label={ATTENDANCE_LABELS[s.attendanceStatus] || s.attendanceStatus}
                          />
                        )}
                      </div>
                      <p className="text-sm font-bold text-[#09265D]">{s.title}</p>
                      <p className="text-xs text-slate-500">
                        {s.courseTitle} • {s.batchName} • {s.teacherName}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#2458CC]">Open</span>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Weekly Grid */}
          {view === "weekly" && (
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
                    <p className="text-xs font-bold text-[#09265D] border-b border-slate-100 pb-1.5">
                      {day.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}
                    </p>
                    {daySessions.length === 0 ? (
                      <p className="text-[11px] text-slate-400">No classes</p>
                    ) : (
                      daySessions.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedSession(s)}
                          className={`w-full text-left p-2 rounded-lg text-[11px] space-y-1 cursor-pointer ${
                            s.status === "cancelled"
                              ? "bg-red-50 text-red-800"
                              : "bg-[#F2F6FF] hover:bg-[#2458CC]/15"
                          }`}
                        >
                          <p className="font-bold text-[#09265D] truncate">{s.title}</p>
                          <p className="text-[#2458CC] font-semibold">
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
          )}

          {/* Monthly Grid */}
          {view === "monthly" && (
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
                        onClick={() => setSelectedSession(s)}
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
          )}
        </>
      )}

      {/* Selected Session Modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl text-xs">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#2458CC] uppercase">
                  {selectedSession.courseTitle}
                </span>
                <h3 className="text-base font-bold text-[#09265D] mt-0.5">
                  {selectedSession.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-slate-600">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedSession.status} />
                {selectedSession.attendanceStatus &&
                  selectedSession.status !== "cancelled" && (
                    <StatusBadge
                      status={selectedSession.attendanceStatus}
                      label={`Attendance: ${
                        ATTENDANCE_LABELS[selectedSession.attendanceStatus] ||
                        selectedSession.attendanceStatus
                      }`}
                    />
                  )}
              </div>
              <p>
                <strong>Batch:</strong> {selectedSession.batchName}
              </p>
              {selectedSession.topic && (
                <p>
                  <strong>Topic:</strong> {selectedSession.topic}
                </p>
              )}
              <p className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#2458CC]" />
                <strong>Instructor:</strong> {selectedSession.teacherName}
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                {new Date(selectedSession.scheduledAt).toLocaleString()} (
                {selectedSession.durationMinutes} mins)
              </p>
              {selectedSession.attendanceRemarks && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#2458CC]" />
                  <span>
                    <strong>Remarks:</strong> {selectedSession.attendanceRemarks}
                  </span>
                </p>
              )}
            </div>

            {selectedSession.meetingUrl &&
              selectedSession.status !== "cancelled" &&
              selectedSession.status !== "completed" && (
                <a
                  href={selectedSession.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold"
                >
                  <Video className="w-4 h-4" />
                  <span>Join Live Class</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
          </div>
        </div>
      )}
    </div>
  );
}
