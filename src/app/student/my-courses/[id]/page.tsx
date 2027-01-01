"use client";

import React, { useState, useEffect, useMemo, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  UserCheck,
  Video,
} from "lucide-react";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";
import { toast } from "@/lib/toast";

interface StudentSessionItem {
  id: string;
  sessionNumber?: number;
  title: string;
  topic?: string;
  scheduledAt: string;
  endTime?: string;
  durationMinutes: number;
  status: string;
  teacherName: string;
  meetingUrl?: string | null;
  myAttendance?: "present" | "absent" | "late" | "excused" | null;
}

interface CourseLearningResponse {
  enrollment: StudentEnrollmentDTO;
  courseDetails: {
    description: string;
    prerequisites?: string;
    targetAudience?: string;
  } | null;
  attendanceSummary?: {
    present: number;
    late: number;
    absent: number;
    excused: number;
    totalMarked: number;
    attendancePercent: number | null;
  };
  sessions: StudentSessionItem[];
  announcements: {
    id: string;
    title: string;
    body: string;
    isPinned: boolean;
    publishedAt: string;
  }[];
}

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

const ATTENDANCE_BADGE: Record<string, string> = {
  present: "bg-emerald-50 text-emerald-700 border-emerald-200",
  late: "bg-amber-50 text-amber-800 border-amber-200",
  absent: "bg-red-50 text-red-700 border-red-200",
  excused: "bg-blue-50 text-[#2458CC] border-blue-200",
};

export default function StudentEnrolledCourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [detail, setDetail] = useState<CourseLearningResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs] = useState(() => Date.now());
  const [copiedLink, setCopiedLink] = useState(false);

  // View-only calendar state
  const [sessionView, setSessionView] = useState<"calendar" | "list">("calendar");
  const [calMonth, setCalMonth] = useState<Date>(() => new Date());
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/student/courses/${encodeURIComponent(id)}`);
        const data = (await res.json()) as CourseLearningResponse & { error?: string };
        if (!active) return;
        if (!res.ok) {
          const message = data.error || "Access denied.";
          setErrorMsg(message);
          toast.error(message);
        } else {
          setDetail(data);
          const firstActive =
            data.sessions.find((s) => s.status === "scheduled" || s.status === "live") ??
            data.sessions[0];
          if (firstActive) {
            const dt = new Date(firstActive.scheduledAt);
            setCalMonth(new Date(dt.getFullYear(), dt.getMonth(), 1));
            setSelectedDayKey(toLocalDateKey(firstActive.scheduledAt));
          } else if (data.enrollment.batch?.startDate) {
            const dt = new Date(data.enrollment.batch.startDate);
            setCalMonth(new Date(dt.getFullYear(), dt.getMonth(), 1));
          }
        }
      } catch {
        if (active) {
          setErrorMsg("Failed to load course.");
          toast.error("Failed to load course.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, StudentSessionItem[]>();
    if (!detail) return map;
    for (const s of detail.sessions) {
      const key = toLocalDateKey(s.scheduledAt);
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    return map;
  }, [detail]);

  const calendarCells = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({ key: string; day: number } | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        key: `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        day: d,
      });
    }
    return cells;
  }, [calMonth]);

  const selectedDaySessions = useMemo(
    () => (selectedDayKey ? sessionsByDay.get(selectedDayKey) ?? [] : []),
    [selectedDayKey, sessionsByDay]
  );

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

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  if (errorMsg || !detail) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-base font-bold text-[#09265D]">
          {errorMsg || "Course access unavailable."}
        </p>
        <Link href="/student/my-courses" className="text-xs font-semibold text-[#2458CC] underline">
          Back to My Courses
        </Link>
      </div>
    );
  }

  const { enrollment, courseDetails, sessions, attendanceSummary } = detail;
  const { course, batch } = enrollment;

  const activeSessions = sessions.filter((s) => s.status !== "cancelled");
  const doneCount = sessions.filter((s) => s.status === "completed").length;
  const progressPercent =
    activeSessions.length > 0 ? Math.round((doneCount / activeSessions.length) * 100) : 0;

  const nextSession =
    activeSessions.find(
      (s) => s.status !== "completed" && new Date(s.scheduledAt).getTime() >= nowMs - 3600000
    ) ?? null;

  const lastSession = activeSessions[activeSessions.length - 1] ?? null;
  const endDateStr = lastSession
    ? toLocalDateKey(lastSession.scheduledAt)
    : batch?.endDate
    ? batch.endDate.slice(0, 10)
    : null;

  const markedSessions = sessions.filter((s) => s.myAttendance);
  const att = attendanceSummary ?? {
    present: 0,
    late: 0,
    absent: 0,
    excused: 0,
    totalMarked: 0,
    attendancePercent: null,
  };

  const renderSessionCard = (s: StudentSessionItem) => {
    const startDt = new Date(s.scheduledAt);
    const endDt = s.endTime
      ? new Date(s.endTime)
      : new Date(startDt.getTime() + s.durationMinutes * 60 * 1000);
    const hasPassed = startDt.getTime() <= nowMs;
    const isCompleted = s.status === "completed";
    const isCancelled = s.status === "cancelled";

    return (
      <div
        key={s.id}
        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2 text-xs"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-extrabold text-[#09265D] leading-snug">
              {s.sessionNumber ? (
                <span className="text-[#2458CC] mr-1">#{s.sessionNumber}</span>
              ) : null}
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
            status={
              isCompleted
                ? "completed"
                : isCancelled
                ? "cancelled"
                : hasPassed
                ? "pending"
                : "scheduled"
            }
            label={
              isCompleted
                ? "Done"
                : isCancelled
                ? "Cancelled"
                : hasPassed
                ? "Pending"
                : "Upcoming"
            }
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60">
          {s.myAttendance ? (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${
                ATTENDANCE_BADGE[s.myAttendance] ?? "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {s.myAttendance}
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">{s.teacherName}</span>
          )}

          {s.meetingUrl && !isCancelled && (
            <a
              href={s.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-[11px] font-bold transition-colors"
            >
              <Video className="w-3 h-3" />
              Join
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Back + Batch Code Top-Right */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link
          href="/student/my-courses"
          className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-[#09265D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Courses
        </Link>

        {batch?.batchCode && (
          <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-[#F2F6FF] text-[#2458CC] border border-[#2458CC]/15">
            Batch Code: {batch.batchCode}
          </span>
        )}
      </div>

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#2458CC] uppercase tracking-wide">
            {course?.language} · {course?.level}
          </span>
          <StatusBadge status={enrollment.enrollmentStatus} />
        </div>

        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight">
            {course?.title || batch?.batchName || "Enrolled Course"}
          </h1>
          {batch && (
            <p className="text-xs sm:text-sm text-slate-600">
              {batch.batchName} · {batch.schedule} ({batch.classTimings}, {batch.timezone})
            </p>
          )}
        </div>

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Sessions Done
            </p>
            <p className="text-lg font-black text-[#09265D] mt-0.5">
              {doneCount} / {activeSessions.length}
            </p>
            <div className="h-1.5 rounded-full bg-slate-200 mt-1.5 overflow-hidden">
              <div
                className="h-full bg-[#2458CC] rounded-full transition-[width] duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
              <ClipboardCheck className="w-3.5 h-3.5 text-[#2458CC]" /> My Attendance
            </p>
            <p className="text-lg font-black text-[#09265D] mt-0.5">
              {att.attendancePercent !== null ? `${att.attendancePercent}%` : "—"}
            </p>
            <p className="text-[11px] text-slate-500">
              {att.totalMarked > 0
                ? `${att.present + att.late} of ${att.totalMarked} classes`
                : "No classes marked yet"}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-[#2458CC]" /> Instructor
            </p>
            <p className="text-sm font-black text-[#09265D] mt-1 truncate">
              {batch?.teacher?.fullName || "Assigned Soon"}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#2458CC]" /> Duration
            </p>
            <p className="text-xs font-extrabold text-[#09265D] mt-1">
              {batch?.startDate ? batch.startDate.slice(0, 10) : "—"} → {endDateStr || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout: Left = Next Class, Meeting Link, Attendance, Overview | Right = View-Only Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-5 min-w-0">
          {/* Next Upcoming Session Spotlight */}
          {nextSession && (
            <div className="rounded-2xl border border-[#2458CC]/25 bg-[linear-gradient(135deg,#F2F6FF_0%,#E8F0FF_100%)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2458CC] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Next Live Class
                </p>
                <h2 className="text-base sm:text-lg font-black text-[#09265D]">
                  {nextSession.sessionNumber ? `#${nextSession.sessionNumber} · ` : ""}
                  {nextSession.title}
                </h2>
                <p className="text-xs text-slate-600">
                  {new Date(nextSession.scheduledAt).toLocaleDateString("en-IN", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}{" "}
                  at{" "}
                  <strong>
                    {new Date(nextSession.scheduledAt).toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </strong>{" "}
                  ({nextSession.durationMinutes} min) · {nextSession.teacherName}
                </p>
              </div>

              {nextSession.meetingUrl && (
                <a
                  href={nextSession.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors shrink-0"
                >
                  <Video className="w-4 h-4" />
                  Join Live Class
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Classroom Meeting Link Card (View-only) */}
          {enrollment.enrollmentStatus === "active" && batch?.meetingLink && (
            <div className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-2xs space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#09265D]">
                <Video className="w-4 h-4 text-emerald-600" />
                <span>Classroom Meeting Link</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-xl border border-slate-200/80 px-3.5 py-2.5">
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
                    onClick={() => void handleCopyMeetingLink(batch.meetingLink!)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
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
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Join
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* My Attendance Card */}
          <section className="bg-white rounded-2xl border border-slate-200/85 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#09265D] flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-[#2458CC]" />
                  My Attendance
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Attendance recorded for this batch by your instructor.
                </p>
              </div>
              {att.attendancePercent !== null && (
                <span className="px-3 py-1 rounded-full bg-[#F2F6FF] text-[#2458CC] text-xs font-black">
                  {att.attendancePercent}%
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 p-3">
                <p className="text-lg font-black text-emerald-700">{att.present}</p>
                <p className="text-[11px] font-bold text-emerald-800">Present</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200/70 p-3">
                <p className="text-lg font-black text-amber-700">{att.late}</p>
                <p className="text-[11px] font-bold text-amber-800">Late</p>
              </div>
              <div className="rounded-xl bg-red-50 border border-red-200/70 p-3">
                <p className="text-lg font-black text-red-700">{att.absent}</p>
                <p className="text-[11px] font-bold text-red-800">Absent</p>
              </div>
              <div className="rounded-xl bg-blue-50 border border-blue-200/70 p-3">
                <p className="text-lg font-black text-[#2458CC]">{att.excused}</p>
                <p className="text-[11px] font-bold text-[#09265D]">Excused</p>
              </div>
            </div>

            {markedSessions.length > 0 ? (
              <div className="divide-y divide-slate-100 border-t border-slate-100 pt-1">
                {markedSessions.map((s) => (
                  <div
                    key={s.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#09265D] truncate">{s.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(s.scheduledAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize shrink-0 ${
                        ATTENDANCE_BADGE[s.myAttendance!] ??
                        "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {s.myAttendance}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-2">
                Your attendance records will appear here after your instructor marks each class.
              </p>
            )}
          </section>

          {/* Course Overview */}
          <section className="bg-white rounded-2xl border border-slate-200/85 p-5 shadow-2xs space-y-3">
            <h2 className="text-sm sm:text-base font-extrabold text-[#09265D]">Course Overview</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {courseDetails?.description || course?.shortDescription || "Course details."}
            </p>
            {course && (
              <p className="text-xs text-slate-500 pt-1 border-t border-slate-100">
                Course Duration: <strong>{course.courseDuration} {course.durationUnit}</strong> ·{" "}
                {course.classesPerWeek} classes/week ({course.classDuration} mins each)
              </p>
            )}
          </section>
        </div>

        {/* RIGHT STICKY SIDEBAR: View-Only Class Sessions Calendar */}
        <aside className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-2xs space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#09265D] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#2458CC]" />
              Class Schedule ({sessions.length})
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
                  const allDone =
                    hasSessions && daySessions.every((s) => s.status === "completed");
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
    </div>
  );
}
