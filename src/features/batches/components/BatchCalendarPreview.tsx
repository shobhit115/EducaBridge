"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Plus,
  RefreshCw,
  Trash2,
  X,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import {
  computeEndTime,
  detectPlannedOverlaps,
  formatTime12h,
  toIsoFromDateAndTime,
  type PlannedSessionPreview,
} from "../services/schedule-generator";

interface BatchCalendarPreviewProps {
  sessions: PlannedSessionPreview[];
  holidays?: string[];
  timezone: string;
  startDate: string;
  allowHolidays?: boolean;
  onChangeSessions: (next: PlannedSessionPreview[]) => void;
  onToggleHoliday?: (dateStr: string) => void;
  onRegenerate?: (preserveManualEdits: boolean) => void;
}

type PreviewMode = "monthly" | "weekly" | "list";

function renumber(list: PlannedSessionPreview[]): PlannedSessionPreview[] {
  const sorted = [...list].sort(
    (a, b) => new Date(a.scheduledAtIso).getTime() - new Date(b.scheduledAtIso).getTime()
  );
  return sorted.map((s, idx) => ({ ...s, sessionNumber: idx + 1 }));
}

export function BatchCalendarPreview({
  sessions,
  holidays = [],
  timezone,
  startDate,
  allowHolidays = false,
  onChangeSessions,
  onToggleHoliday,
  onRegenerate,
}: BatchCalendarPreviewProps) {
  const [mode, setMode] = useState<PreviewMode>("list");
  const [anchorDate, setAnchorDate] = useState<Date>(() =>
    startDate ? new Date(`${startDate}T00:00:00`) : new Date()
  );
  const [editing, setEditing] = useState<PlannedSessionPreview | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("10:00");
  const [editDuration, setEditDuration] = useState(60);
  const [editTitle, setEditTitle] = useState("");

  const [showAddExtra, setShowAddExtra] = useState(false);
  const [extraDate, setExtraDate] = useState(startDate || "");
  const [extraTime, setExtraTime] = useState("10:00");
  const [extraDuration, setExtraDuration] = useState(60);
  const [extraTitle, setExtraTitle] = useState("Extra Practice Session");

  const [showRegenWarning, setShowRegenWarning] = useState(false);

  const holidaySet = useMemo(() => new Set(holidays), [holidays]);
  const manualCount = useMemo(
    () => sessions.filter((s) => s.isManuallyEdited || s.isExtra).length,
    [sessions]
  );
  const overlapIds = useMemo(() => new Set(detectPlannedOverlaps(sessions)), [sessions]);

  const monthDays = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const count = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: count }).map((_, i) => {
      const d = new Date(year, month, i + 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return { dateObj: d, dateStr: `${y}-${m}-${day}`, weekday: d.getDay() };
    });
  }, [anchorDate]);

  const weekDays = useMemo(() => {
    const start = new Date(anchorDate);
    start.setDate(anchorDate.getDate() - anchorDate.getDay());
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return { dateObj: d, dateStr: `${y}-${m}-${day}`, weekday: d.getDay() };
    });
  }, [anchorDate]);

  const navigate = (dir: -1 | 1) => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (mode === "weekly") next.setDate(prev.getDate() + dir * 7);
      else next.setMonth(prev.getMonth() + dir);
      return next;
    });
  };

  const openEdit = (s: PlannedSessionPreview) => {
    setEditing(s);
    setEditDate(s.date);
    setEditTime(s.startTime);
    setEditDuration(s.durationMinutes);
    setEditTitle(s.title);
  };

  const saveEdit = () => {
    if (!editing || !editDate || !editTime) return;
    const endTime = computeEndTime(editTime, editDuration);
    const scheduledAtIso = toIsoFromDateAndTime(editDate, editTime, timezone);
    const next = sessions.map((s) =>
      s.tempId === editing.tempId
        ? {
            ...s,
            date: editDate,
            startTime: editTime,
            endTime,
            durationMinutes: editDuration,
            scheduledAtIso,
            title: editTitle.trim() || s.title,
            isManuallyEdited: true,
          }
        : s
    );
    onChangeSessions(renumber(next));
    setEditing(null);
  };

  const removeSession = (tempId: string) => {
    onChangeSessions(renumber(sessions.filter((s) => s.tempId !== tempId)));
    setEditing(null);
  };

  const addExtra = () => {
    if (!extraDate || !extraTime) return;
    const endTime = computeEndTime(extraTime, extraDuration);
    const scheduledAtIso = toIsoFromDateAndTime(extraDate, extraTime, timezone);
    const extra: PlannedSessionPreview = {
      tempId: `extra_${Date.now()}`,
      sessionNumber: sessions.length + 1,
      date: extraDate,
      startTime: extraTime,
      endTime,
      durationMinutes: extraDuration,
      scheduledAtIso,
      title: extraTitle.trim() || "Extra Class Session",
      isManuallyEdited: true,
      isExtra: true,
    };
    onChangeSessions(renumber([...sessions, extra]));
    setShowAddExtra(false);
  };

  const handleRegenClick = () => {
    if (manualCount > 0) {
      setShowRegenWarning(true);
    } else {
      onRegenerate?.(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(["monthly", "weekly", "list"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                  mode === m ? "bg-white text-[#09265D] shadow-2xs" : "text-slate-600"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <span className="text-xs font-bold text-[#2458CC] bg-[#F2F6FF] px-2.5 py-1 rounded-lg">
            {sessions.length} Planned Sessions
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddExtra(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#09265D] hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#2458CC]" />
            Extra Class
          </button>
          {onRegenerate && (
            <button
              type="button"
              onClick={handleRegenClick}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate
            </button>
          )}
        </div>
      </div>

      {overlapIds.size > 0 && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Warning: {overlapIds.size} session(s) overlap in time. Adjust them before creating the batch.
          </span>
        </div>
      )}

      {/* Period Navigation */}
      {mode !== "list" && (
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-[#09265D]">
            {mode === "weekly"
              ? `${weekDays[0].dateStr} to ${weekDays[6].dateStr}`
              : anchorDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
          </span>
          <button
            type="button"
            onClick={() => navigate(1)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Monthly View */}
      {mode === "monthly" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {monthDays.map(({ dateObj, dateStr, weekday }) => {
            const isWeekend = weekday === 0 || weekday === 6;
            const isHoliday = allowHolidays && holidaySet.has(dateStr);
            const daySessions = sessions.filter((s) => s.date === dateStr);
            return (
              <div
                key={dateStr}
                className={`rounded-xl border p-2 min-h-20 space-y-1 text-[11px] ${
                  isHoliday
                    ? "bg-amber-50/70 border-amber-200"
                    : isWeekend
                    ? "bg-slate-50/80 border-slate-200/80"
                    : "bg-white border-slate-200/80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-600">
                    {dateObj.getDate()}{" "}
                    <span className="font-normal text-[10px] text-slate-400">
                      {dateObj.toLocaleDateString("en-IN", { weekday: "short" })}
                    </span>
                  </span>
                  {allowHolidays && onToggleHoliday && (
                    <button
                      type="button"
                      onClick={() => onToggleHoliday(dateStr)}
                      title={isHoliday ? "Unmark Holiday" : "Mark as Holiday"}
                      className={`text-[9px] px-1.5 py-0.5 rounded font-semibold cursor-pointer ${
                        isHoliday
                          ? "bg-amber-200 text-amber-900"
                          : "text-slate-400 hover:bg-slate-100"
                      }`}
                    >
                      {isHoliday ? "Holiday" : "Hol"}
                    </button>
                  )}
                </div>

                {daySessions.map((s) => (
                  <button
                    key={s.tempId}
                    type="button"
                    onClick={() => openEdit(s)}
                    className={`w-full text-left p-1.5 rounded-lg text-[10px] space-y-0.5 cursor-pointer border ${
                      overlapIds.has(s.tempId)
                        ? "bg-red-50 border-red-300 text-red-900"
                        : s.isManuallyEdited
                        ? "bg-indigo-50 border-indigo-200 text-[#09265D]"
                        : "bg-[#F2F6FF] border-blue-200/70 text-[#09265D]"
                    }`}
                  >
                    <p className="font-bold truncate">
                      #{s.sessionNumber} · {formatTime12h(s.startTime)}
                    </p>
                    <p className="text-[9px] text-slate-500 truncate">{s.durationMinutes}m</p>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Weekly View */}
      {mode === "weekly" && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
          {weekDays.map(({ dateObj, dateStr }) => {
            const isHoliday = holidaySet.has(dateStr);
            const daySessions = sessions.filter((s) => s.date === dateStr);
            return (
              <div
                key={dateStr}
                className={`rounded-xl border p-2.5 min-h-32 space-y-2 text-xs ${
                  isHoliday ? "bg-amber-50/70 border-amber-200" : "bg-white border-slate-200/80"
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="font-bold text-[#09265D]">
                    {dateObj.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}
                  </span>
                  {isHoliday && (
                    <span className="text-[9px] font-bold text-amber-800 bg-amber-200 px-1.5 py-0.5 rounded">
                      Holiday
                    </span>
                  )}
                </div>
                {daySessions.length === 0 ? (
                  <p className="text-[11px] text-slate-400">No class</p>
                ) : (
                  daySessions.map((s) => (
                    <button
                      key={s.tempId}
                      type="button"
                      onClick={() => openEdit(s)}
                      className="w-full text-left p-2 rounded-lg bg-[#F2F6FF] text-[11px] space-y-0.5 cursor-pointer"
                    >
                      <p className="font-bold text-[#09265D]">Session #{s.sessionNumber}</p>
                      <p className="text-[#2458CC]">
                        {formatTime12h(s.startTime)} – {formatTime12h(s.endTime)}
                      </p>
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {mode === "list" && (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-80 overflow-y-auto">
          {sessions.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">
              No sessions generated for the selected dates and weekdays.
            </p>
          ) : (
            sessions.map((s) => (
              <div
                key={s.tempId}
                className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-[#F2F6FF] text-[#2458CC] font-bold flex items-center justify-center shrink-0">
                    {s.sessionNumber}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#09265D] truncate">
                      {s.title}
                      {s.isManuallyEdited && (
                        <span className="ml-2 text-[10px] text-indigo-600 font-bold">
                          (Edited)
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-2">
                      <Calendar className="w-3 h-3" />
                      {s.date}
                      <Clock className="w-3 h-3 ml-1" />
                      {formatTime12h(s.startTime)} – {formatTime12h(s.endTime)} ({s.durationMinutes} min)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSession(s.tempId)}
                    className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Edit Single Session Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-bold text-[#09265D]">
                Edit Session #{editing.sessionNumber}
              </h4>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Start Time</label>
                <input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={15}
                max={360}
                value={editDuration}
                onChange={(e) => setEditDuration(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => removeSession(editing.tempId)}
                className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 font-semibold cursor-pointer"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="px-3.5 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
              >
                Save Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Extra Session Modal */}
      {showAddExtra && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-bold text-[#09265D]">Add Extra Session</h4>
              <button type="button" onClick={() => setShowAddExtra(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Title</label>
              <input
                type="text"
                value={extraTitle}
                onChange={(e) => setExtraTitle(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  value={extraDate}
                  onChange={(e) => setExtraDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Start Time</label>
                <input
                  type="time"
                  value={extraTime}
                  onChange={(e) => setExtraTime(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={15}
                max={360}
                value={extraDuration}
                onChange={(e) => setExtraDuration(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddExtra(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addExtra}
                className="px-3.5 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
              >
                Add Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Regenerate Warning Modal */}
      {showRegenWarning && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 shadow-xl text-xs">
            <div className="flex items-center gap-2 text-amber-700 font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Preserve Manual Edits?</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              You have <strong>{manualCount}</strong> manually edited or extra session(s).
              Regenerating from the weekly pattern can either keep those custom sessions or
              overwrite the entire schedule.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRegenWarning(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRegenWarning(false);
                  onRegenerate?.(true);
                }}
                className="px-3 py-1.5 rounded-lg border border-[#2458CC] text-[#2458CC] font-semibold cursor-pointer"
              >
                Keep Manual Edits
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRegenWarning(false);
                  onRegenerate?.(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
              >
                Overwrite All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
