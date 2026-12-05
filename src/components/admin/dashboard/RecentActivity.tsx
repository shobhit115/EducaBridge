import React from "react";
import { Activity } from "lucide-react";

interface ActivityItem {
  id: string;
  action: string;
  actorEmail: string;
  actorRole: string;
  createdAt: string;
}

export function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#09265D]">Recent Activity</h3>
        <Activity className="w-4 h-4 text-[#2458CC]" />
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">No recent audit events recorded.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 last:border-none last:pb-0"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#09265D] truncate">
                  {item.action.replace(/\./g, " • ").replace(/_/g, " ")}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {item.actorEmail} ({item.actorRole})
                </p>
              </div>
              <span className="text-[11px] text-slate-400 shrink-0">
                {new Date(item.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
