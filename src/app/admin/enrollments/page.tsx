"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ClipboardCheck, CheckCircle2, Clock, Award, Search } from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { TableSkeleton } from "@/components/admin/shared/LoadingSkeleton";
import { EmptyState } from "@/components/admin/shared/EmptyState";

interface EnrollmentRow {
  id: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  batchName: string;
  paymentRef: string;
  paymentStatus: string;
  enrollmentStatus: string;
  enrolledAt: string;
}

export default function AdminEnrollmentsPage() {
  const [rows, setRows] = useState<EnrollmentRow[]>([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, pending: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/admin/enrollments?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRows(data.enrollments || []);
        if (data.summary) setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (enrollmentId: string, nextStatus: string) => {
    setErrorMsg(null);
    const res = await fetch("/api/admin/enrollments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrollmentId, enrollmentStatus: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Unable to update enrolment status.");
    } else {
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enrolments Management"
        description="Track student enrolments, payment verification status, and cohort access."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Enrolments" value={summary.total} icon={ClipboardCheck} loading={loading} />
        <StatCard label="Active" value={summary.active} icon={CheckCircle2} loading={loading} />
        <StatCard label="Pending" value={summary.pending} icon={Clock} loading={loading} />
        <StatCard label="Completed" value={summary.completed} icon={Award} loading={loading} />
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, course, or batch…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
        >
          <option value="All">All Enrolment Statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="suspended">Suspended</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No enrolments found"
          description="Enrolments appear here once students enrol in courses or batches."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Course & Batch</th>
                  <th className="py-3 px-4">Payment Ref</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Enrolment</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#09265D]">{r.studentName}</p>
                      <p className="text-[11px] text-slate-400">{r.studentEmail}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-700">{r.courseTitle}</p>
                      <p className="text-[11px] text-slate-500">{r.batchName}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{r.paymentRef}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={r.paymentStatus} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={r.enrollmentStatus} />
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(r.enrolledAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <select
                        value={r.enrollmentStatus}
                        onChange={(e) => handleStatusChange(r.id, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700"
                      >
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="suspended">Suspended</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
