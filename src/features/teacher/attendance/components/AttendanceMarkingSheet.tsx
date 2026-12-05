"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Edit3,
  History,
  Loader2,
  X,
} from "lucide-react";
import type {
  AttendanceRosterStudent,
  AttendanceSessionDetail,
  AttendanceStatus,
} from "../types/attendance.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

interface AttendanceMarkingSheetProps {
  detail: AttendanceSessionDetail;
  onRefresh: () => void;
}

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; activeClass: string }[] = [
  { value: "present", label: "Present", activeClass: "bg-emerald-600 text-white border-emerald-600" },
  { value: "absent", label: "Absent", activeClass: "bg-red-600 text-white border-red-600" },
  { value: "late", label: "Late", activeClass: "bg-amber-500 text-white border-amber-500" },
  { value: "excused", label: "Excused", activeClass: "bg-[#2458CC] text-white border-[#2458CC]" },
];

export function AttendanceMarkingSheet({ detail, onRefresh }: AttendanceMarkingSheetProps) {
  const { session, corrections } = detail;
  const isSubmitted = session.attendanceStatus === "submitted";

  const [rows, setRows] = useState<AttendanceRosterStudent[]>(detail.students);
  useEffect(() => {
    setRows(detail.students);
  }, [detail.students]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showAbsentConfirm, setShowAbsentConfirm] = useState(false);

  // Correction modal state
  const [correctingRow, setCorrectingRow] = useState<AttendanceRosterStudent | null>(null);
  const [correctedStatus, setCorrectedStatus] = useState<AttendanceStatus>("present");
  const [correctionReason, setCorrectionReason] = useState("");
  const [correcting, setCorrecting] = useState(false);

  const counts = useMemo(() => {
    return {
      present: rows.filter((r) => r.status === "present").length,
      absent: rows.filter((r) => r.status === "absent").length,
      late: rows.filter((r) => r.status === "late").length,
      excused: rows.filter((r) => r.status === "excused").length,
      unmarked: rows.filter((r) => r.status === "unmarked").length,
    };
  }, [rows]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    if (isSubmitted || !session.canSubmit) return;
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
  };

  const setStudentRemarks = (studentId: string, remarks: string) => {
    if (isSubmitted || !session.canSubmit) return;
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r))
    );
  };

  const markAllPresent = () => {
    if (isSubmitted || !session.canSubmit) return;
    setRows((prev) => prev.map((r) => ({ ...r, status: "present" })));
  };

  const confirmMarkRemainingAbsent = () => {
    setRows((prev) =>
      prev.map((r) => (r.status === "unmarked" ? { ...r, status: "absent" } : r))
    );
    setShowAbsentConfirm(false);
  };

  const handleSubmitAttendance = async () => {
    setShowSubmitConfirm(false);
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/teacher/attendance/${encodeURIComponent(session.batchId)}/${encodeURIComponent(session.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entries: rows.map((r) => ({
              studentId: r.studentId,
              status: r.status,
              remarks: r.remarks,
            })),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to submit attendance.");
      } else {
        setSuccessMsg("Attendance submitted and recorded successfully.");
        onRefresh();
      }
    } catch {
      setErrorMsg("Network error submitting attendance.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorrectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctingRow) return;
    setCorrecting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(
        `/api/teacher/attendance/${encodeURIComponent(session.batchId)}/${encodeURIComponent(session.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: correctingRow.studentId,
            updatedStatus: correctedStatus,
            reason: correctionReason,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to apply attendance correction.");
      } else {
        setCorrectingRow(null);
        setCorrectionReason("");
        setSuccessMsg("Attendance correction recorded with audit trail.");
        onRefresh();
      }
    } finally {
      setCorrecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Session Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#2458CC] uppercase">
            {session.courseTitle} • {session.batchName} ({session.batchCode})
          </span>
          <StatusBadge
            status={isSubmitted ? "active" : "pending"}
            label={isSubmitted ? "Submitted" : "Pending Submission"}
          />
        </div>
        <h1 className="text-lg sm:text-xl font-bold text-[#09265D]">{session.title}</h1>
        <p className="text-xs text-slate-500">
          {new Date(session.scheduledAt).toLocaleString()} ({session.durationMinutes} mins •{" "}
          {session.timezone})
        </p>

        {!session.isEnded && !isSubmitted && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
            This class session has not ended yet. Attendance can be submitted once the scheduled session ends.
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Summary Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Present", val: counts.present, cls: "text-emerald-700 bg-emerald-50 border-emerald-200" },
          { label: "Absent", val: counts.absent, cls: "text-red-700 bg-red-50 border-red-200" },
          { label: "Late", val: counts.late, cls: "text-amber-700 bg-amber-50 border-amber-200" },
          { label: "Excused", val: counts.excused, cls: "text-[#2458CC] bg-[#F2F6FF] border-blue-200" },
          { label: "Unmarked", val: counts.unmarked, cls: "text-slate-700 bg-white border-slate-200" },
        ].map((item) => (
          <div key={item.label} className={`p-3 rounded-xl border text-center ${item.cls}`}>
            <p className="text-[11px] font-semibold uppercase">{item.label}</p>
            <p className="text-xl font-bold mt-0.5">{item.val}</p>
          </div>
        ))}
      </div>

      {/* Bulk Quick Actions (only when editable) */}
      {!isSubmitted && session.canSubmit && rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200/80 p-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={markAllPresent}
              className="px-3.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
            >
              Mark All Present
            </button>
            {counts.unmarked > 0 && (
              <button
                type="button"
                onClick={() => setShowAbsentConfirm(true)}
                className="px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
              >
                Mark Remaining Unmarked Absent ({counts.unmarked})
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={counts.unmarked > 0 || submitting}
            onClick={() => setShowSubmitConfirm(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Submit Attendance
          </button>
        </div>
      )}

      {/* Student Roster: Touch-friendly cards on mobile + clean table on desktop */}
      {rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-500">
          No active enrolled students found in this batch.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((student) => (
            <div
              key={student.studentId}
              className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#09265D]">{student.fullName}</p>
                <p className="text-xs text-slate-500 truncate">{student.email}</p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                {isSubmitted ? (
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={student.status === "present" || student.status === "late" ? "active" : student.status}
                      label={student.status.toUpperCase()}
                    />
                    {student.remarks && (
                      <span className="text-xs text-slate-500 italic">&ldquo;{student.remarks}&rdquo;</span>
                    )}
                    {session.canCorrect && (
                      <button
                        type="button"
                        onClick={() => {
                          setCorrectingRow(student);
                          setCorrectedStatus(
                            student.status === "unmarked" ? "present" : student.status
                          );
                          setCorrectionReason("");
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-[#2458CC] cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Correct
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-4 gap-1.5">
                      {STATUS_OPTIONS.map((opt) => {
                        const active = student.status === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={!session.canSubmit}
                            onClick={() => setStudentStatus(student.studentId, opt.value)}
                            className={`px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                              active
                                ? opt.activeClass
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      disabled={!session.canSubmit}
                      value={student.remarks}
                      onChange={(e) => setStudentRemarks(student.studentId, e.target.value)}
                      placeholder="Optional remarks…"
                      className="px-3 py-2 rounded-lg border border-slate-200 text-xs w-full sm:w-44"
                    />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Correction Audit History */}
      {corrections.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
          <h2 className="text-sm font-bold text-[#09265D] flex items-center gap-2">
            <History className="w-4 h-4 text-[#2458CC]" />
            Attendance Correction Audit History
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            {corrections.map((c) => (
              <div key={c.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <p className="font-bold text-[#09265D]">
                    {c.studentName}:{" "}
                    <span className="uppercase text-slate-500">{c.originalStatus}</span> →{" "}
                    <span className="uppercase text-[#2458CC]">{c.updatedStatus}</span>
                  </p>
                  <p className="text-slate-600">Reason: {c.reason}</p>
                </div>
                <span className="text-[11px] text-slate-400">
                  {c.correctedByEmail} • {new Date(c.correctedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirm Mark Remaining Absent */}
      {showAbsentConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-[#09265D]">Mark Remaining Students Absent?</h3>
            <p className="text-xs text-slate-600">
              This will mark {counts.unmarked} currently unmarked student(s) as{" "}
              <strong>Absent</strong>. You can still adjust individual statuses before submitting.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAbsentConfirm(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmMarkRemainingAbsent}
                className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Absent
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Final Submission */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-[#09265D]">Confirm Attendance Submission</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Summary: <strong>{counts.present} Present</strong>,{" "}
              <strong>{counts.absent} Absent</strong>, <strong>{counts.late} Late</strong>,{" "}
              <strong>{counts.excused} Excused</strong>. Once submitted, any changes require an
              audited correction reason.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Review Again
              </button>
              <button
                type="button"
                onClick={handleSubmitAttendance}
                className="px-4 py-2 rounded-lg bg-[#2458CC] text-white text-xs font-semibold cursor-pointer"
              >
                Submit Attendance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Correction Modal */}
      {correctingRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCorrectSubmit}
            className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#09265D]">
                Correct Attendance — {correctingRow.fullName}
              </h3>
              <button type="button" onClick={() => setCorrectingRow(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Updated Status</label>
              <select
                value={correctedStatus}
                onChange={(e) => setCorrectedStatus(e.target.value as AttendanceStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="excused">Excused</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Correction Reason (Required for Audit Log) *
              </label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                placeholder="e.g., Student joined 10 minutes late due to connectivity issue"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCorrectingRow(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={correcting}
                className="px-4 py-2 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
              >
                {correcting ? "Saving…" : "Save Correction"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
