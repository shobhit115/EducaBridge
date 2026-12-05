"use client";

import React, { useState, useEffect, useCallback } from "react";
import { IndianRupee, CheckCircle2, Clock, XCircle, RotateCcw, Search } from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { TableSkeleton } from "@/components/admin/shared/LoadingSkeleton";
import { EmptyState } from "@/components/admin/shared/EmptyState";

interface PaymentRow {
  id: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  batchName: string;
  amount: number;
  currency: string;
  gateway: string;
  paymentMethod: string;
  gatewayTransactionId: string;
  paymentStatus: string;
  createdAt: string;
}

export default function AdminPaymentsPage() {
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [summary, setSummary] = useState({
    totalRevenue: 0,
    successful: 0,
    pending: 0,
    failed: 0,
    refunded: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/admin/payments?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRows(data.payments || []);
        if (data.summary) setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApproveManual = async (paymentId: string) => {
    setApprovingId(paymentId);
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}/approve`, {
        method: "POST",
      });
      if (res.ok) {
        loadData();
      }
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Revenue"
        description="Review Razorpay transactions, verify manual UPI/bank transfers, and track revenue."
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label="Total Revenue"
          value={`₹${summary.totalRevenue.toLocaleString("en-IN")}`}
          icon={IndianRupee}
          loading={loading}
        />
        <StatCard label="Successful" value={summary.successful} icon={CheckCircle2} loading={loading} />
        <StatCard label="Pending" value={summary.pending} icon={Clock} loading={loading} />
        <StatCard label="Failed" value={summary.failed} icon={XCircle} loading={loading} />
        <StatCard label="Refunded" value={summary.refunded} icon={RotateCcw} loading={loading} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, course, or transaction ID…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
        >
          <option value="All">All Payment Statuses</option>
          <option value="captured">Captured / Paid</option>
          <option value="pending_manual_approval">Pending Manual Approval</option>
          <option value="created">Created / Unpaid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={IndianRupee}
          title="No payment records found"
          description="Transactions will appear here once students initiate checkout."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Course & Batch</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#09265D]">{p.studentName}</p>
                      <p className="text-[11px] text-slate-400">{p.studentEmail}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-700">{p.courseTitle}</p>
                      <p className="text-[11px] text-slate-500">{p.batchName}</p>
                    </td>
                    <td className="py-3 px-4 font-bold text-[#09265D]">
                      ₹{p.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 uppercase text-[11px] text-slate-600">
                      {p.paymentMethod}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      {p.gatewayTransactionId}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={p.paymentStatus} />
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {p.paymentStatus === "pending_manual_approval" ? (
                        <button
                          type="button"
                          disabled={approvingId === p.id}
                          onClick={() => handleApproveManual(p.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          {approvingId === p.id ? "Approving…" : "Approve & Enrol"}
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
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
