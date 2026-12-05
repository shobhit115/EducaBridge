import React from "react";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  loading?: boolean;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  loading = false,
}: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium text-slate-500 truncate">{label}</p>
        {loading ? (
          <div className="h-7 w-20 rounded-md bg-slate-100 animate-pulse" />
        ) : (
          <p className="text-xl sm:text-2xl font-bold text-[#09265D] tracking-tight">
            {value}
          </p>
        )}
        {hint && <p className="text-[11px] text-slate-400 truncate">{hint}</p>}
      </div>
      <div className="w-9 h-9 rounded-lg bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4" />
      </div>
    </div>
  );
}
