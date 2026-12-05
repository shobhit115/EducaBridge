"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Layers, Calendar, Users, Clock, ClipboardCheck, Loader2 } from "lucide-react";
import type { TeacherBatchDTO } from "@/features/teacher/types/teacher.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

type BatchFilter = "all" | "active" | "upcoming" | "completed" | "cancelled";

export default function TeacherBatchesPage() {
  const [batches, setBatches] = useState<TeacherBatchDTO[]>([]);
  const [filter, setFilter] = useState<BatchFilter>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/teacher/batches");
        if (res.ok) {
          const data = await res.json();
          setBatches(data.batches || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return batches;
    if (filter === "active") {
      return batches.filter((b) => ["open", "ongoing", "full"].includes(b.status));
    }
    return batches.filter((b) => b.status === filter);
  }, [batches, filter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">My Batches</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          View cohorts assigned to you, enrolled students, schedules, and attendance.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "active", "upcoming", "completed", "cancelled"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
              filter === tab
                ? "bg-[#2458CC] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <Layers className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#09265D]">No batches found</p>
          <p className="text-xs text-slate-500">
            Assigned batches from the academy administrator will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-[#2458CC] bg-[#F2F6FF] px-2 py-0.5 rounded">
                      {b.batchCode}
                    </span>
                    <span className="ml-2 text-[11px] font-semibold uppercase text-slate-400">
                      {b.batchType}
                    </span>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <h2 className="text-base font-bold text-[#09265D]">{b.batchName}</h2>
                <p className="text-xs font-medium text-slate-600">
                  {b.courseTitle} • {b.language} ({b.level})
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                    {b.schedule}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                    {b.classTimings}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#2458CC]" />
                    {b.enrolledCount} enrolled students
                  </p>
                  {(b.startDate || b.endDate) && (
                    <p className="text-slate-500">
                      {b.startDate ? new Date(b.startDate).toLocaleDateString() : "TBA"} –{" "}
                      {b.endDate ? new Date(b.endDate).toLocaleDateString() : "Ongoing"}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                <Link
                  href={`/teacher/batches/${b.id}`}
                  className="px-3.5 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold"
                >
                  View Batch
                </Link>
                <Link
                  href={`/teacher/batches/${b.id}/attendance`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#09265D] text-xs font-semibold"
                >
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#2458CC]" />
                  Take Attendance
                </Link>
                <Link
                  href="/teacher/schedule"
                  className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold"
                >
                  Schedule
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
