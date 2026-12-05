"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { Calendar, Clock, Video, ExternalLink, ClipboardCheck, CheckCircle2, X, Loader2 } from "lucide-react";
import type { TeacherSessionDTO } from "@/features/teacher/types/teacher.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

export default function TeacherSchedulePage() {
  const [sessions, setSessions] = useState<TeacherSessionDTO[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [batchFilter, setBatchFilter] = useState("All");
  const [tab, setTab] = useState<"upcoming" | "past" | "weekly">("upcoming");
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<TeacherSessionDTO | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/schedule");
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
        setBatches(data.batches || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const byBatch =
      batchFilter === "All" ? sessions : sessions.filter((s) => s.batchId === batchFilter);
    if (tab === "upcoming") return byBatch.filter((s) => !s.isEnded && s.status !== "cancelled");
    if (tab === "past") return byBatch.filter((s) => s.isEnded);
    return byBatch;
  }, [sessions, batchFilter, tab]);

  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const handleUpdateSession = async (markConducted: boolean) => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch("/api/teacher/schedule", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: selected.id, notes, markConducted }),
      });
      if (res.ok) {
        setSelected(null);
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">My Schedule</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            View class sessions across all your assigned batches.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 w-fit">
          {(["upcoming", "past", "weekly"] as const).map((mode) => (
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
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 p-4">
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
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : tab === "weekly" ? (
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
                      onClick={() => {
                        setSelected(s);
                        setNotes(s.notes || "");
                      }}
                      className="w-full text-left p-2 rounded-lg bg-[#F2F6FF] text-[11px] space-y-0.5 cursor-pointer"
                    >
                      <p className="font-bold text-[#09265D] truncate">{s.title}</p>
                      <p className="text-[#2458CC]">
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
                {s.meetingUrl && s.status !== "cancelled" && (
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
                  onClick={() => {
                    setSelected(s);
                    setNotes(s.notes || "");
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Notes
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="font-bold text-[#2458CC]">{selected.courseTitle}</p>
                <h3 className="text-sm font-bold text-[#09265D]">{selected.title}</h3>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Class Notes / Session Summary
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add topics covered or homework notes..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleUpdateSession(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold text-[#09265D] cursor-pointer"
              >
                Save Notes
              </button>
              {selected.status !== "completed" && selected.status !== "cancelled" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateSession(true)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark Conducted
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
