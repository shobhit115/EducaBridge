"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  BatchWorkspace,
  type WorkspaceSession,
  type WorkspaceStudent,
} from "@/features/batches/components/BatchWorkspace";

interface AdminBatchDetailPayload {
  batch: {
    id: string;
    courseId: string | null;
    courseTitle: string;
    courseStatus?: "draft" | "published" | "archived";
    batchName: string;
    batchCode: string;
    startDate: string | null;
    endDate: string | null;
    schedule: string;
    classTimings: string;
    timezone: string;
    teacherId: string | null;
    teacher: { id: string; fullName: string; email: string } | null;
    capacity: number;
    enrolledCount: number;
    price: number | null;
    meetingLink: string | null;
    status: string;
  };
  sessions: WorkspaceSession[];
  students: {
    studentId: string;
    fullName: string;
    email: string;
    phone: string;
    enrolledAt: string;
  }[];
  teachers: { id: string; fullName: string; email: string }[];
}

export default function AdminBatchDetailPage() {
  const params = useParams<{ id: string }>();
  const batchId = params.id;

  const [data, setData] = useState<AdminBatchDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`);
      if (res.ok) {
        setData(await res.json());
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

  if (loading && !data) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm font-bold text-[#09265D]">Batch not found.</p>
        <Link href="/admin/courses" className="text-xs font-semibold text-[#2458CC] underline">
          Back to Courses
        </Link>
      </div>
    );
  }

  const students: WorkspaceStudent[] = data.students.map((s) => ({
    id: s.studentId,
    fullName: s.fullName,
    email: s.email,
    phone: s.phone,
    enrolledAt: s.enrolledAt,
  }));

  return (
    <BatchWorkspace
      role="admin"
      batch={{
        id: data.batch.id,
        courseId: data.batch.courseId,
        courseTitle: data.batch.courseTitle,
        courseStatus: data.batch.courseStatus,
        batchName: data.batch.batchName,
        batchCode: data.batch.batchCode,
        startDate: data.batch.startDate,
        endDate: data.batch.endDate,
        schedule: data.batch.schedule,
        classTimings: data.batch.classTimings,
        timezone: data.batch.timezone,
        teacherId: data.batch.teacherId,
        teacherName: data.batch.teacher?.fullName || "Unassigned",
        capacity: data.batch.capacity,
        price: data.batch.price,
        meetingLink: data.batch.meetingLink,
        status: data.batch.status,
      }}
      sessions={data.sessions}
      students={students}
      teachers={data.teachers}
      backHref={data.batch.courseId ? `/admin/courses/${data.batch.courseId}` : "/admin/courses"}
      backLabel={data.batch.courseId ? `Back to ${data.batch.courseTitle}` : "Back to Courses"}
      onRefresh={() => void load()}
    />
  );
}
