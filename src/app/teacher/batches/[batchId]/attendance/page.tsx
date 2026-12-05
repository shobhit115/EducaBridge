"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardCheck, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

interface BatchAttendanceDetail {
  batch: {
    id: string;
    batchName: string;
    batchCode: string;
    courseTitle: string;
  };
  students: {
    id: string;
    fullName: string;
    email: string;
    attendancePercent: number | null;
  }[];
  sessions: {
    id: string;
    title: string;
    scheduledAt: string;
    status: string;
    attendanceStatus: "pending" | "submitted";
  }[];
}

export default function TeacherBatchAttendancePage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(params);
  const [data, setData] = useState<BatchAttendanceDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/teacher/batches/${encodeURIComponent(batchId)}`);
        if (res.ok) setData(await res.json());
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

  if (!data) {
    return (
      <div className="py-16 text-center text-sm font-bold text-[#09265D]">
        Batch not found or unauthorized.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/teacher/batches/${batchId}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#09265D]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to {data.batch.batchName}
      </Link>

      <div>
        <h1 className="text-xl font-bold text-[#09265D]">
          Attendance — {data.batch.batchName}
        </h1>
        <p className="text-xs text-slate-500">
          {data.batch.courseTitle} ({data.batch.batchCode})
        </p>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
        <h2 className="text-sm font-bold text-[#09265D]">Class Sessions</h2>
        {data.sessions.length === 0 ? (
          <p className="text-xs text-slate-400">No sessions scheduled.</p>
        ) : (
          <div className="space-y-2.5">
            {data.sessions.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#09265D]">{s.title}</p>
                  <p className="text-slate-500">{new Date(s.scheduledAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    status={s.attendanceStatus === "submitted" ? "active" : "pending"}
                    label={s.attendanceStatus}
                  />
                  {s.status !== "cancelled" && (
                    <Link
                      href={`/teacher/batches/${batchId}/attendance/${s.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      {s.attendanceStatus === "submitted" ? "View / Correct" : "Mark"}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
        <h2 className="text-sm font-bold text-[#09265D]">Student Attendance Summary</h2>
        <div className="divide-y divide-slate-100 text-xs">
          {data.students.map((st) => (
            <div key={st.id} className="py-2.5 flex items-center justify-between">
              <div>
                <p className="font-bold text-[#09265D]">{st.fullName}</p>
                <p className="text-slate-400">{st.email}</p>
              </div>
              <span className="font-bold text-[#09265D]">
                {st.attendancePercent !== null ? `${st.attendancePercent}%` : "—"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
