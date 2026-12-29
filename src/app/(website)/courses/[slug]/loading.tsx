import React from "react";

export default function CourseDetailLoading() {
  return (
    <div
      className="bg-slate-50/50 py-10 sm:py-14 animate-pulse"
      aria-busy="true"
      aria-label="Loading course details"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="h-4 w-32 rounded-full bg-slate-200/80" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Main Course Overview Skeleton */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex-1 space-y-3">
                  <div className="h-3.5 w-40 rounded-full bg-slate-200/80" />
                  <div className="h-8 w-3/4 rounded-lg bg-slate-200/90" />
                  <div className="space-y-2">
                    <div className="h-4 w-full rounded-full bg-slate-200/70" />
                    <div className="h-4 w-5/6 rounded-full bg-slate-200/60" />
                  </div>
                </div>
                <div className="w-32 sm:w-40 h-36 sm:h-40 rounded-2xl bg-slate-100 shrink-0 self-center sm:self-end" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-20 rounded-2xl bg-slate-100" />
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 space-y-4">
              <div className="h-5 w-44 rounded-lg bg-slate-200/80" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-5 rounded-full bg-slate-100" />
                ))}
              </div>
            </div>
          </div>

          {/* Buy Sidebar Skeleton */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-3 w-20 rounded-full bg-slate-200/70" />
                <div className="h-9 w-32 rounded-lg bg-slate-200/90" />
              </div>
              <div className="h-6 w-20 rounded-full bg-slate-200/70" />
            </div>
            <div className="space-y-2.5">
              <div className="h-4 w-44 rounded-full bg-slate-200/80" />
              <div className="h-20 rounded-xl bg-slate-100" />
            </div>
            <div className="h-12 w-full rounded-full bg-slate-200/90" />
            <div className="h-10 w-full rounded-full bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
