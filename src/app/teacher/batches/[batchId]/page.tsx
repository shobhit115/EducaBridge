"use client";

import React, { useCallback, useEffect, useState, use } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import {
  BatchWorkspace,
  type WorkspaceSession,
  type WorkspaceStudent,
} from "@/features/batches/components/BatchWorkspace";

interface TeacherBatchDetailResponse {
  batch: {
    id: string;
    batchName: string;
    batchCode: string;
    courseTitle: string;
    schedule: string;
    classTimings: string;
    timezone: string;
    startDate: string | null;
    endDate: string | null;
    teacherName: string;
    meetingLink: string | null;
    status: string;
    capacity: number;
  };
  students: {
    id: string;
    fullName: string;
    email: string;
    phone?: string;
    enrolledAt?: string;
    attendancePercent: number | null;
  }[];
  sessions: {
    id: string;
    sessionNumber?: number;
    title: string;
    topic?: string;
    scheduledAt: string;
    endTime?: string;
    durationMinutes: number;
    status: string;
    attendanceStatus: "pending" | "submitted";
    attendanceCount?: number;
    meetingUrl?: string | null;
  }[];
}

export default function TeacherBatchDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(params);
  const [detail, setDetail] = useState<TeacherBatchDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/teacher/batches/${encodeURIComponent(batchId)}`);
      if (res.ok) {
        setDetail(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) void load();
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [load]);

  if (loading && !detail) {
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

  const sessions: WorkspaceSession[] = detail.sessions.map((s, idx) => ({
    id: s.id,
    sessionNumber: s.sessionNumber ?? idx + 1,
    title: s.title,
    topic: s.topic,
    scheduledAt: s.scheduledAt,
    endTime:
      s.endTime ??
      new Date(new Date(s.scheduledAt).getTime() + s.durationMinutes * 60 * 1000).toISOString(),
    durationMinutes: s.durationMinutes,
    meetingUrl: s.meetingUrl || detail.batch.meetingLink || "",
    status: s.status,
    attendanceStatus: s.attendanceStatus,
    attendanceCount: s.attendanceCount,
  }));

  const students: WorkspaceStudent[] = detail.students.map((s) => ({
    id: s.id,
    fullName: s.fullName,
    email: s.email,
    phone: s.phone,
    enrolledAt: s.enrolledAt ?? new Date().toISOString(),
    attendancePercent: s.attendancePercent,
  }));

  return (
    <BatchWorkspace
      role="teacher"
      batch={{
        id: detail.batch.id,
        courseTitle: detail.batch.courseTitle,
        batchName: detail.batch.batchName,
        batchCode: detail.batch.batchCode,
        startDate: detail.batch.startDate,
        endDate: detail.batch.endDate,
        schedule: detail.batch.schedule,
        classTimings: detail.batch.classTimings,
        timezone: detail.batch.timezone,
        teacherName: detail.batch.teacherName,
        capacity: detail.batch.capacity,
        meetingLink: detail.batch.meetingLink,
        status: detail.batch.status,
      }}
      sessions={sessions}
      students={students}
      backHref="/teacher/batches"
      backLabel="Back to My Batches"
      onRefresh={() => void load()}
    />
  );
}
