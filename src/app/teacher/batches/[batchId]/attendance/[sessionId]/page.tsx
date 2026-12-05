"use client";

import React, { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { AttendanceMarkingSheet } from "@/features/teacher/attendance/components/AttendanceMarkingSheet";
import type { AttendanceSessionDetail } from "@/features/teacher/attendance/types/attendance.types";

export default function TeacherSessionAttendancePage({
  params,
}: {
  params: Promise<{ batchId: string; sessionId: string }>;
}) {
  const { batchId, sessionId } = use(params);
  const [detail, setDetail] = useState<AttendanceSessionDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/teacher/attendance/${encodeURIComponent(batchId)}/${encodeURIComponent(sessionId)}`
      );
      if (res.ok) {
        setDetail(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [batchId, sessionId]);

  useEffect(() => {
    load();
  }, [load]);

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
        <p className="text-sm font-bold text-[#09265D]">Session not found or unauthorized.</p>
        <Link href="/teacher/attendance" className="text-xs font-semibold text-[#2458CC] underline">
          Back to Attendance
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        href={`/teacher/batches/${batchId}/attendance`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#09265D]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Batch Attendance
      </Link>

      <AttendanceMarkingSheet detail={detail} onRefresh={load} />
    </div>
  );
}
