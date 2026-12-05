import React from "react";
import { BarChart3 } from "lucide-react";

interface SeriesPoint {
  label: string;
  value: number;
}

interface BatchUtilizationPoint {
  label: string;
  enrolled: number;
  capacity: number;
}

interface AnalyticsChartsProps {
  enrollmentsByMonth: SeriesPoint[];
  revenueByMonth: SeriesPoint[];
  coursePopularity: SeriesPoint[];
  batchUtilization: BatchUtilizationPoint[];
}

function BarSeriesCard({
  title,
  subtitle,
  data,
  formatValue = (v: number) => String(v),
}: {
  title: string;
  subtitle: string;
  data: SeriesPoint[];
  formatValue?: (v: number) => string;
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
      <div>
        <h3 className="text-sm font-bold text-[#09265D]">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      {data.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
          <BarChart3 className="w-5 h-5 text-slate-300" />
          <span>No recorded data yet.</span>
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.map((item) => {
            const pct = Math.round((item.value / maxVal) * 100);
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 truncate pr-2">
                    {item.label}
                  </span>
                  <span className="font-bold text-[#09265D] shrink-0">
                    {formatValue(item.value)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2458CC] transition-all"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AnalyticsCharts({
  enrollmentsByMonth,
  revenueByMonth,
  coursePopularity,
  batchUtilization,
}: AnalyticsChartsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <BarSeriesCard
        title="Student Enrolment Overview"
        subtitle="Monthly enrolments over the last 6 months"
        data={enrollmentsByMonth}
      />

      <BarSeriesCard
        title="Revenue Overview"
        subtitle="Verified monthly revenue (INR)"
        data={revenueByMonth}
        formatValue={(v) => `₹${v.toLocaleString("en-IN")}`}
      />

      <BarSeriesCard
        title="Course Popularity"
        subtitle="Top courses by total enrolments"
        data={coursePopularity}
        formatValue={(v) => `${v} enrolled`}
      />

      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#09265D]">Batch Capacity Utilisation</h3>
          <p className="text-xs text-slate-500">Enrolled seats vs total capacity</p>
        </div>

        {batchUtilization.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
            <BarChart3 className="w-5 h-5 text-slate-300" />
            <span>No active batches yet.</span>
          </div>
        ) : (
          <div className="space-y-3">
            {batchUtilization.map((b) => {
              const pct = b.capacity > 0 ? Math.min(100, Math.round((b.enrolled / b.capacity) * 100)) : 0;
              return (
                <div key={b.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#09265D]">{b.label}</span>
                    <span className="text-slate-500">
                      {b.enrolled}/{b.capacity} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 90 ? "bg-amber-500" : "bg-[#2458CC]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
