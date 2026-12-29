import React from "react";

export function CoursesCatalogSkeleton() {
  return (
    <div className="space-y-8 animate-pulse" aria-busy="true" aria-label="Loading courses">
      {/* Filter Bar Skeleton */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="flex flex-wrap gap-2">
          {["w-28", "w-20", "w-20", "w-20", "w-20"].map((w, i) => (
            <div key={i} className={`h-9 ${w} rounded-full bg-slate-200/80`} />
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <div className="h-10 sm:w-60 rounded-full bg-slate-200/80" />
          <div className="h-10 w-36 rounded-full bg-slate-200/80" />
        </div>
      </div>

      {/* Count line skeleton */}
      <div className="h-3.5 w-32 rounded-full bg-slate-200/80" />

      {/* 2-Column Modern Course Card Skeletons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-3xl border border-slate-200/80 bg-white p-6 flex flex-col justify-between gap-5"
          >
            <div className="flex items-stretch justify-between gap-4">
              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-16 rounded-full bg-slate-200/80" />
                  <div className="h-3 w-24 rounded-full bg-slate-200/70" />
                </div>
                <div className="h-6 w-3/4 rounded-lg bg-slate-200/90" />
                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded-full bg-slate-200/70" />
                  <div className="h-3.5 w-5/6 rounded-full bg-slate-200/60" />
                </div>
                <div className="flex items-center gap-4 pt-1">
                  <div className="h-3 w-20 rounded-full bg-slate-200/70" />
                  <div className="h-3 w-24 rounded-full bg-slate-200/70" />
                </div>
              </div>

              <div className="w-28 sm:w-36 h-36 sm:h-40 shrink-0 rounded-2xl bg-slate-100" />
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              <div className="h-7 w-28 rounded-lg bg-slate-200/80" />
              <div className="h-10 w-36 rounded-full bg-slate-200/90" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
