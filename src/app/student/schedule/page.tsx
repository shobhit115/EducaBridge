"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Calendar, Clock, Video, ExternalLink, UserCheck, X, Loader2 } from "lucide-react";
import type { StudentClassSessionDTO } from "@/features/student/types/student.types";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { EmptyState } from "@/components/student/shared/EmptyState";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

export default function StudentSchedulePage() {
  const [sessions, setSessions] = useState<StudentClassSessionDTO[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState<"agenda" | "weekly" | "monthly">("agenda");
  const [courseFilter, setCourseFilter] = useState("All");
  const [batchFilter, setBatchFilter] = useState("All");
  const [selectedSession, setSelectedSession] = useState<StudentClassSessionDTO | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/student/schedule");
        if (res.ok) {
          const data = await res.json();
          setSessions(data.sessions || []);
          setCourses(data.courses || []);
          setBatches(data.batches || []);
        }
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

  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthDays = Array.from({ length: daysInMonth }).map(
    (_, i) => new Date(now.getFullYear(), now.getMonth(), i + 1)
  );

  return (
    <div className="space-y-6">
      <StudentPageHeader
        title="My Schedule"
        description="Unified class calendar across all your active enrolled courses."
        actions={
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            {(["agenda", "weekly", "monthly"] as const).map((mode) => (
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

      <div className="bg-white rounded-xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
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

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No scheduled classes"
          description="Your upcoming live sessions across enrolled batches will appear here."
        />
      ) : (
        <>
          {/* Agenda / List View (also ideal on mobile) */}
          {view === "agenda" && (
            <div className="space-y-3">
              {filtered.map((s) => {
                const start = new Date(s.scheduledAt);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSession(s)}
                    className="w-full text-left bg-white rounded-xl border border-slate-200/80 p-4 hover:border-[#2458CC]/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#F2F6FF] text-[#2458CC] text-[10px] font-bold">
                          {s.courseTitle}
                        </span>
                        <span className="text-[11px] text-slate-500">{s.batchName}</span>
                        <StatusBadge status={s.status} />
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

          {/* Weekly Grid */}
          {view === "weekly" && (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {weekDays.map((day) => {
                const daySessions = filtered.filter((s) => {
                  const d = new Date(s.scheduledAt);
                  return (
                    d.getFullYear() === day.getFullYear() &&
                    d.getMonth() === day.getMonth() &&
                    d.getDate() === day.getDate()
                  );
                });
                return (
                  <div
                    key={day.toISOString()}
                    className="bg-white rounded-xl border border-slate-200/80 p-3 space-y-2 min-h-32"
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
                          className="w-full text-left p-2 rounded-lg bg-[#F2F6FF] hover:bg-[#2458CC]/15 text-[11px] space-y-0.5 cursor-pointer"
                        >
                          <p className="font-bold text-[#09265D] truncate">{s.title}</p>
                          <p className="text-[#2458CC] font-semibold">
                            {new Date(s.scheduledAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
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
                const daySessions = filtered.filter((s) => {
                  const d = new Date(s.scheduledAt);
                  return (
                    d.getFullYear() === day.getFullYear() &&
                    d.getMonth() === day.getMonth() &&
                    d.getDate() === day.getDate()
                  );
                });
                return (
                  <div
                    key={day.toISOString()}
                    className="bg-white rounded-xl border border-slate-200/80 p-2.5 min-h-24 space-y-1.5"
                  >
                    <p className="text-[11px] font-bold text-slate-500">{day.getDate()}</p>
                    {daySessions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSession(s)}
                        className="w-full text-left px-2 py-1 rounded bg-[#F2F6FF] text-[#09265D] text-[10px] font-semibold truncate cursor-pointer"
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
              <p>
                <strong>Batch:</strong> {selectedSession.batchName}
              </p>
              <p className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#2458CC]" />
                <strong>Instructor:</strong> {selectedSession.teacherName}
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                {new Date(selectedSession.scheduledAt).toLocaleString()} (
                {selectedSession.durationMinutes} mins)
              </p>
            </div>

            {selectedSession.meetingUrl && (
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
