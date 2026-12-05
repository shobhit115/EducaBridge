"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { WelcomeHeader } from "@/components/admin/dashboard/WelcomeHeader";
import { StatsGrid, type OverviewKpis } from "@/components/admin/dashboard/StatsGrid";
import { AnalyticsCharts } from "@/components/admin/dashboard/AnalyticsCharts";
import { RecentActivity } from "@/components/admin/dashboard/RecentActivity";
import { RecentEnrollments } from "@/components/admin/dashboard/RecentEnrollments";
import { UpcomingClasses } from "@/components/admin/dashboard/UpcomingClasses";

interface OverviewResponse {
  adminEmail: string;
  kpis: OverviewKpis;
  charts: {
    enrollmentsByMonth: { label: string; value: number }[];
    revenueByMonth: { label: string; value: number }[];
    coursePopularity: { label: string; value: number }[];
    batchUtilization: { label: string; enrolled: number; capacity: number }[];
  };
  recentActivity: {
    id: string;
    action: string;
    actorEmail: string;
    actorRole: string;
    createdAt: string;
  }[];
  recentEnrollments: {
    id: string;
    studentName: string;
    studentEmail: string;
    courseTitle: string;
    batchName: string;
    paymentStatus: string;
    enrollmentStatus: string;
    enrolledAt: string;
  }[];
  upcomingClasses: {
    id: string;
    title: string;
    courseName: string;
    batchName: string;
    teacherName: string;
    scheduledAt: string;
    status: string;
  }[];
  coursesNeedingAttention: {
    id: string;
    title: string;
    status: string;
    reason: string;
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/overview");
      if (!res.ok) {
        setErrorMsg("Unable to load dashboard analytics.");
      } else {
        setData(await res.json());
      }
    } catch {
      setErrorMsg("Network error loading dashboard overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  return (
    <div className="space-y-6">
      <WelcomeHeader adminEmail={data?.adminEmail || "Admin"} />

      {errorMsg && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <StatsGrid kpis={data?.kpis ?? null} loading={loading} />

      <AnalyticsCharts
        enrollmentsByMonth={data?.charts.enrollmentsByMonth ?? []}
        revenueByMonth={data?.charts.revenueByMonth ?? []}
        coursePopularity={data?.charts.coursePopularity ?? []}
        batchUtilization={data?.charts.batchUtilization ?? []}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <RecentEnrollments items={data?.recentEnrollments ?? []} />
        </div>
        <div className="space-y-4">
          <UpcomingClasses items={data?.upcomingClasses ?? []} />
          <RecentActivity items={data?.recentActivity ?? []} />
        </div>
      </div>

      {data && data.coursesNeedingAttention.length > 0 && (
        <div className="bg-white rounded-xl border border-amber-200 p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-[#09265D]">Courses Requiring Attention</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.coursesNeedingAttention.map((c) => (
              <Link
                key={c.id}
                href={`/admin/courses/${c.id}/edit`}
                className="p-3 rounded-lg bg-amber-50/70 border border-amber-200/80 hover:border-amber-300 transition-colors"
              >
                <p className="text-xs font-bold text-[#09265D] truncate">{c.title}</p>
                <p className="text-[11px] text-amber-800 mt-0.5">{c.reason}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
