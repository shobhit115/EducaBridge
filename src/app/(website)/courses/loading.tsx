import React from "react";
import { CoursesCatalogSkeleton } from "./CoursesCatalogSkeleton";

export default function CoursesLoading() {
  return (
    <div className="bg-white overflow-x-clip">
      {/* Header Banner */}
      <section className="relative bg-[#1953d1] text-white pt-10 pb-20 sm:pt-14 sm:pb-24 overflow-clip">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <div className="h-3.5 w-24 rounded-full bg-white/25 animate-pulse" />
            <h1 className="font-black text-white tracking-tight leading-tight text-[clamp(2rem,1.4rem+2.5vw,3rem)]">
              Our Language Courses
            </h1>
            <div className="space-y-2 max-w-xl animate-pulse">
              <div className="h-4 w-full rounded-full bg-white/20" />
              <div className="h-4 w-3/4 rounded-full bg-white/15" />
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="absolute -bottom-[1px] inset-x-0 w-full overflow-hidden leading-none z-10 pointer-events-none"
        >
          <svg
            className="w-full h-10 sm:h-14 block min-w-[700px]"
            viewBox="0 24 150 28"
            preserveAspectRatio="none"
          >
            <defs>
              <path
                id="courses-loading-wave"
                d="M-160 44c30 0 58-18 88-18s 58 18 88 18 58-18 88-18 58 18 88 18 v44h-352z"
              />
            </defs>
            <use
              href="#courses-loading-wave"
              x="48"
              y="7"
              fill="#FFFFFF"
              className="wave-layer-4"
            />
          </svg>
        </div>
      </section>

      <section className="py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <CoursesCatalogSkeleton />
      </section>
    </div>
  );
}
