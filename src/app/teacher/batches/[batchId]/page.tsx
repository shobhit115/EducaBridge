"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardCheck, Users, Calendar, FileText, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

interface BatchDetailResponse {
  batch: {
    id: string;
    batchName: string;
    batchCode: string;
    batchType: string;
    courseTitle: string;
    language: string;
    level: string;
    schedule: string;
    classTimings: string;
    timezone: string;
    startDate: string | null;
    endDate: string | null;
    teacherName: string;
    status: string;
    enrolledCount: number;
  };
  students: {
    id: string;
    fullName: string;
    email: string;
    enrollmentStatus: string;
    attendancePercent: number | null;
    assignmentSummary: string;
  }[];
  sessions: {
    id: string;
    title: string;
    scheduledAt: string;
    durationMinutes: number;
    status: string;
    attendanceStatus: "pending" | "submitted";
  }[];
  assignments: {
    id: string;
    title: string;
    dueAt: string;
    maxScore: number;
  }[];
}

export default function TeacherBatchDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(params);
  const [detail, setDetail] = useState<BatchDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/teacher/batches/${encodeURIComponent(batchId)}`);
        if (res.ok) {
          setDetail(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [batchId]);

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm font-bold text-[#09265D]">Batch not found or unauthorized.</p>
        <Link href="/teacher/batches" className="text-xs font-semibold text-[#2458CC] underline">
          Back to My Batches
        </Link>
      </div>
    );
  }

  const { batch, students, sessions, assignments } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/teacher/batches"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#09265D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Batches
        </Link>
        <Link
          href={`/teacher/batches/${batch.id}/attendance`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold"
        >
          <ClipboardCheck className="w-4 h-4" />
          Batch Attendance
        </Link>
      </div>

      {/* Overview */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold text-[#2458CC]">{batch.batchCode}</span>
          <StatusBadge status={batch.status} />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">{batch.batchName}</h1>
        <p className="text-xs sm:text-sm text-slate-600">
          {batch.courseTitle} • {batch.language} ({batch.level}) • {batch.schedule} •{" "}
          {batch.classTimings} ({batch.timezone})
        </p>
      </div>

      {/* Students Table */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#2458CC]" />
          <h2 className="text-sm font-bold text-[#09265D]">
            Enrolled Students ({students.length})
          </h2>
        </div>
        {students.length === 0 ? (
          <p className="text-xs text-slate-400 p-6 text-center">No active enrolled students yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Enrolment</th>
                  <th className="py-3 px-4">Attendance %</th>
                  <th className="py-3 px-4">Assignments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#09265D]">{s.fullName}</p>
                      <p className="text-[11px] text-slate-400">{s.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={s.enrollmentStatus} />
                    </td>
                    <td className="py-3 px-4 font-bold text-[#09265D]">
                      {s.attendancePercent !== null ? `${s.attendancePercent}%` : "No sessions yet"}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{s.assignmentSummary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Class Sessions */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#2458CC]" />
          <h2 className="text-sm font-bold text-[#09265D]">Class Sessions ({sessions.length})</h2>
        </div>
        {sessions.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No class sessions scheduled yet.</p>
        ) : (
          <div className="space-y-2.5">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#09265D]">{s.title}</p>
                  <p className="text-slate-500">
                    {new Date(s.scheduledAt).toLocaleString()} • {s.durationMinutes} mins
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={s.status} />
                  <StatusBadge
                    status={s.attendanceStatus === "submitted" ? "active" : "pending"}
                    label={`Attendance: ${s.attendanceStatus}`}
                  />
                  {s.status !== "cancelled" && (
                    <Link
                      href={`/teacher/batches/${batch.id}/attendance/${s.id}`}
                      className="px-3 py-1.5 rounded-lg bg-[#F2F6FF] hover:bg-[#2458CC] text-[#2458CC] hover:text-white font-semibold"
                    >
                      {s.attendanceStatus === "submitted" ? "View / Correct" : "Mark Attendance"}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Assignments */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#09265D] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#2458CC]" /> Assignments ({assignments.length})
          </h2>
          <Link href="/teacher/assignments" className="text-xs font-semibold text-[#2458CC]">
            Manage Assignments
          </Link>
        </div>
        {assignments.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No assignments for this batch yet.</p>
        ) : (
          <div className="space-y-2">
            {assignments.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-[#F5F6F8] flex justify-between text-xs">
                <span className="font-semibold text-[#09265D]">{a.title}</span>
                <span className="text-slate-500">
                  Due {new Date(a.dueAt).toLocaleDateString()} • {a.maxScore} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
