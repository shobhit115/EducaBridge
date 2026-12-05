import React from "react";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-white border border-slate-200/80" />
        ))}
      </div>
      <div className="h-56 rounded-2xl bg-white border border-slate-200/80" />
    </div>
  );
}
