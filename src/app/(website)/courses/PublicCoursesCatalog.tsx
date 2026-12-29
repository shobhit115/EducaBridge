"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Globe2,
  Search,
  Users,
} from "lucide-react";
import type { CourseDTO } from "@/features/courses/types/course.types";
import { getLanguageVisual } from "@/features/courses/constants/language-visuals";

const LANGUAGES = ["All", "French", "English", "German", "Spanish"] as const;

interface PublicCoursesCatalogProps {
  courses: CourseDTO[];
}

function isCourseAvailable(course: CourseDTO): boolean {
  return course.status === "published" && (course.openBatchCount ?? 0) > 0;
}

export default function PublicCoursesCatalog({
  courses,
}: PublicCoursesCatalogProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialLanguage = searchParams.get("language") || "All";

  const [selectedLanguage, setSelectedLanguage] = useState<string>(
    LANGUAGES.includes(initialLanguage as (typeof LANGUAGES)[number])
      ? initialLanguage
      : "All"
  );
  const [availabilityFilter, setAvailabilityFilter] = useState<
    "all" | "available" | "coming_soon"
  >("all");
  const [search, setSearch] = useState("");

  const handleLanguageSelect = (lang: string) => {
    setSelectedLanguage(lang);
    const params = new URLSearchParams(searchParams.toString());
    if (lang === "All") {
      params.delete("language");
    } else {
      params.set("language", lang);
    }
    const qs = params.toString();
    router.replace(qs ? `/courses?${qs}` : "/courses", { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((course) => {
      if (
        selectedLanguage !== "All" &&
        course.language.toLowerCase() !== selectedLanguage.toLowerCase()
      ) {
        return false;
      }
      const available = isCourseAvailable(course);
      if (availabilityFilter === "available" && !available) return false;
      if (availabilityFilter === "coming_soon" && available) return false;
      if (q) {
        const haystack = [
          course.title,
          course.language,
          course.level,
          course.courseType,
          course.examType || "",
          course.shortDescription,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [courses, selectedLanguage, availabilityFilter, search]);

  return (
    <div className="space-y-8">
      {/* Clean Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        {/* Language Filter Pills */}
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter courses by language"
        >
          {LANGUAGES.map((lang) => {
            const active = selectedLanguage === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => handleLanguageSelect(lang)}
                aria-pressed={active}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#09265D] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {lang === "All" ? "All Languages" : lang}
              </button>
            );
          })}
        </div>

        {/* Search & Availability */}
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses…"
              aria-label="Search courses"
              className="w-full pl-9 pr-4 py-2 rounded-full border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30 focus:border-[#2458CC]"
            />
          </div>

          <select
            value={availabilityFilter}
            onChange={(e) =>
              setAvailabilityFilter(
                e.target.value as "all" | "available" | "coming_soon"
              )
            }
            aria-label="Filter by availability"
            className="px-4 py-2 rounded-full border border-slate-200 bg-white text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30 cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="available">Available Now</option>
            <option value="coming_soon">Coming Soon</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <p className="text-xs font-semibold text-slate-500">
        Showing {filtered.length} {filtered.length === 1 ? "course" : "courses"}
        {selectedLanguage !== "All" ? ` in ${selectedLanguage}` : ""}
      </p>

      {/* Course Cards Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 space-y-3">
          <Globe2 className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-[#09265D]">
            No courses found
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try switching to another language or clearing your search filters.
          </p>
          <button
            type="button"
            onClick={() => {
              handleLanguageSelect("All");
              setAvailabilityFilter("all");
              setSearch("");
            }}
            className="inline-flex items-center px-4 py-2 rounded-full bg-[#09265D] text-white text-xs font-bold hover:bg-[#2458CC] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
          {filtered.map((course) => {
            const available = isCourseAvailable(course);
            const visual = getLanguageVisual(course.language, course.title);
            return (
              <article
                key={course.id}
                className={`group relative rounded-3xl border border-slate-200/80 ${visual.hoverBorder} ${visual.cardBg} p-6 shadow-xs hover:shadow-xl hover:shadow-[#09265D]/[0.07] hover:-translate-y-1 transition-all duration-300 overflow-clip flex flex-col justify-between gap-5`}
              >
                {/* Upper Row: Course Info (Left) + Blended Landmark SVG (Right) */}
                <div className="flex items-stretch justify-between gap-4">
                  <div className="relative z-10 flex-1 min-w-0 space-y-2.5">
                    {/* Compact Status + Meta Line */}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-bold ${
                          available ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            available ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                        />
                        {available ? "Available" : "Coming Soon"}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={`font-bold uppercase tracking-wider text-[11px] ${visual.accentText}`}
                      >
                        {course.language} · {course.level}
                      </span>
                    </div>

                    {/* Title */}
                    <h2 className="text-xl font-black text-[#09265D] leading-snug tracking-tight">
                      <Link
                        href={`/courses/${course.slug}`}
                        className="hover:text-[#2458CC] transition-colors"
                      >
                        {course.title}
                      </Link>
                    </h2>

                    {/* Description */}
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {course.shortDescription}
                    </p>

                    {/* Compact Details */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                        {course.courseDuration} {course.durationUnit}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#2458CC]" />
                        {available
                          ? `${course.openBatchCount} open batch${
                              course.openBatchCount === 1 ? "" : "es"
                            }`
                          : "Opening soon"}
                      </span>
                      {course.examType && (
                        <span className="text-slate-500">{course.examType}</span>
                      )}
                    </div>
                  </div>

                  {/* Right-Side Seamlessly Blended Landmark SVG */}
                  <Link
                    href={`/courses/${course.slug}`}
                    aria-hidden="true"
                    tabIndex={-1}
                    className="relative z-0 w-28 sm:w-36 shrink-0 self-end -mr-2 sm:-mr-3 -mb-1 flex items-end justify-end"
                  >
                    {visual.symbolSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={visual.symbolSrc}
                        alt=""
                        width={160}
                        height={160}
                        className="w-full h-36 sm:h-44 object-contain object-bottom transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.06]"
                      />
                    ) : course.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={course.thumbnail}
                        alt=""
                        className="w-full h-36 sm:h-44 object-contain object-bottom"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-2xl bg-[#2458CC]/10 flex items-center justify-center text-[#2458CC]">
                        <Globe2 className="w-10 h-10" />
                      </div>
                    )}
                  </Link>
                </div>

                {/* Clean Bottom Price + CTA Bar */}
                <footer className="relative z-10 pt-4 border-t border-slate-200/70 flex items-center justify-between gap-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-[#09265D] tracking-tight">
                      ₹{course.basePrice.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Course fee
                    </span>
                  </div>

                  <Link
                    href={`/courses/${course.slug}`}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#09265D] ${visual.ctaHover} text-white text-xs sm:text-sm font-bold transition-colors`}
                  >
                    <span>
                      Explore Course
                      <span className="sr-only"> — {course.title}</span>
                    </span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
