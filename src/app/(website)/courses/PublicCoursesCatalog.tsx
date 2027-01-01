"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Globe2, RotateCcw, Search } from "lucide-react";
import type { CourseDTO } from "@/features/courses/types/course.types";
import { CourseCard } from "@/features/courses/components/CourseCard";
import { getLanguageVisual } from "@/features/courses/constants/language-visuals";
import { isCourseAvailable } from "@/features/courses/utils/course-metrics";

const LANGUAGES = ["All", "French", "English", "German", "Spanish"] as const;

interface PublicCoursesCatalogProps {
  courses: CourseDTO[];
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
  const [courseTypeFilter, setCourseTypeFilter] = useState<string>("All");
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

  const hasActiveFilters =
    selectedLanguage !== "All" ||
    courseTypeFilter !== "All" ||
    availabilityFilter !== "all" ||
    Boolean(search.trim());

  const resetFilters = () => {
    handleLanguageSelect("All");
    setCourseTypeFilter("All");
    setAvailabilityFilter("all");
    setSearch("");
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
      if (courseTypeFilter !== "All" && course.courseType !== courseTypeFilter) {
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
  }, [courses, selectedLanguage, courseTypeFilter, availabilityFilter, search]);

  return (
    <div className="space-y-8">
      {/* Filter Bar */}
      <search aria-label="Filter language courses">
        <div className="space-y-4 pb-6 border-b border-slate-200">
          {/* Language Filter Pills with existing SVG symbols */}
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter courses by language"
          >
            {LANGUAGES.map((lang) => {
              const active = selectedLanguage === lang;
              const visual = lang !== "All" ? getLanguageVisual(lang) : null;

              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleLanguageSelect(lang)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                    active
                      ? "bg-[#09265D] border-[#09265D] text-white shadow-sm"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                  }`}
                >
                  {visual?.symbolSrc && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={visual.symbolSrc}
                      alt=""
                      width={18}
                      height={18}
                      className={`w-4 h-4 object-contain shrink-0 ${
                        active ? "brightness-110" : ""
                      }`}
                    />
                  )}
                  <span>{lang === "All" ? "All Languages" : lang}</span>
                </button>
              );
            })}
          </div>

          {/* Search, Type & Availability Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses or exams…"
                aria-label="Search courses"
                className="w-full pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25 focus:border-[#2458CC]"
              />
            </div>

            <select
              value={courseTypeFilter}
              onChange={(e) => setCourseTypeFilter(e.target.value)}
              aria-label="Filter by course type"
              className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25 cursor-pointer"
            >
              <option value="All">All Course Types</option>
              <option value="General Language Learning">General Language Learning</option>
              <option value="Exam Preparation">Exam Preparation</option>
            </select>

            <select
              value={availabilityFilter}
              onChange={(e) =>
                setAvailabilityFilter(
                  e.target.value as "all" | "available" | "coming_soon"
                )
              }
              aria-label="Filter by availability"
              className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25 cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="available">Available Now</option>
              <option value="coming_soon">Coming Soon</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#2458CC] hover:text-[#09265D] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </search>

      {/* Results Count */}
      <p className="text-xs font-semibold text-slate-500">
        Showing {filtered.length} {filtered.length === 1 ? "course" : "courses"}
        {selectedLanguage !== "All" ? ` in ${selectedLanguage}` : ""}
        {courseTypeFilter !== "All" ? ` · ${courseTypeFilter}` : ""}
      </p>

      {/* Course Cards Grid (Reuses shared CourseCard used in Student Portal & Admin Preview) */}
      {filtered.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 space-y-3">
          <Globe2 className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-[#09265D]">
            No courses found
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try switching to another language, course type, or clearing your search filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#09265D] text-white text-xs font-bold hover:bg-[#2458CC] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
          {filtered.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              href={`/courses/${course.slug}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
