"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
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
  const [loadFailed, setLoadFailed] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const res = await fetch("/api/admin/overview");
      if (!res.ok) {
        setLoadFailed(true);
        toast.error("Unable to load dashboard analytics.");
      } else {
        setData(await res.json());
      }
    } catch {
      setLoadFailed(true);
      toast.error("Network error loading dashboard overview.");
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

      {loadFailed && !data && !loading && (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#09265D] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry Loading Analytics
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
