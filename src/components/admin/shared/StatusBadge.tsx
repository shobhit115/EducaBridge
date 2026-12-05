import React from "react";

const VARIANT_CLASSES: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  captured: "bg-emerald-50 text-emerald-700 border-emerald-200",
  open: "bg-emerald-50 text-emerald-700 border-emerald-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  connected: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ongoing: "bg-[#F2F6FF] text-[#2458CC] border-blue-200",
  upcoming: "bg-[#F2F6FF] text-[#2458CC] border-blue-200",
  scheduled: "bg-[#F2F6FF] text-[#2458CC] border-blue-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
  draft: "bg-amber-50 text-amber-700 border-amber-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  created: "bg-amber-50 text-amber-700 border-amber-200",
  pending_manual_approval: "bg-amber-50 text-amber-700 border-amber-200",
  full: "bg-amber-50 text-amber-700 border-amber-200",
  queued: "bg-amber-50 text-amber-700 border-amber-200",
  archived: "bg-slate-100 text-slate-500 border-slate-200",
  inactive: "bg-slate-100 text-slate-500 border-slate-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  suspended: "bg-red-50 text-red-700 border-red-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  refunded: "bg-purple-50 text-purple-700 border-purple-200",
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const key = status.toLowerCase();
  const style =
    VARIANT_CLASSES[key] || "bg-slate-100 text-slate-700 border-slate-200";
  const display =
    label ||
    status
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${style}`}
    >
      {display}
    </span>
  );
}
