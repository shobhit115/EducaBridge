import React from "react";

const STYLES: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  submitted: "bg-[#F2F6FF] text-[#2458CC] border-blue-200",
  reviewed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  scheduled: "bg-[#F2F6FF] text-[#2458CC] border-blue-200",
  live: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
  upcoming: "bg-[#F2F6FF] text-[#2458CC] border-blue-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  overdue: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  suspended: "bg-red-50 text-red-700 border-red-200",
  present: "bg-emerald-50 text-emerald-700 border-emerald-200",
  late: "bg-amber-50 text-amber-700 border-amber-200",
  excused: "bg-[#F2F6FF] text-[#2458CC] border-blue-200",
  absent: "bg-red-50 text-red-700 border-red-200",
  not_marked: "bg-slate-100 text-slate-600 border-slate-200",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const key = status.toLowerCase();
  const cls = STYLES[key] || "bg-slate-100 text-slate-700 border-slate-200";
  const text =
    label || status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${cls}`}
    >
      {text}
    </span>
  );
}
