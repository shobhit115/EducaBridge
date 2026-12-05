import React from "react";
import { Calendar } from "lucide-react";
import { StatusBadge } from "../shared/StatusBadge";

interface UpcomingClassItem {
  id: string;
  title: string;
  courseName: string;
  batchName: string;
  teacherName: string;
  scheduledAt: string;
  status: string;
}

export function UpcomingClasses({ items }: { items: UpcomingClassItem[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#09265D]">Upcoming Classes</h3>
        <Calendar className="w-4 h-4 text-[#2458CC]" />
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">
          No upcoming class sessions scheduled.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((cls) => (
            <div
              key={cls.id}
              className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 last:border-none last:pb-0"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-[#09265D] truncate">{cls.courseName}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {cls.batchName} • {cls.teacherName}
                </p>
                <p className="text-[11px] text-slate-400">
                  {new Date(cls.scheduledAt).toLocaleString()}
                </p>
              </div>
              <StatusBadge status={cls.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
