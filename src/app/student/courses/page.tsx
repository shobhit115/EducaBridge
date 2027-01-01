"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { CourseFilters } from "@/features/courses/components/CourseFilters";
import { CourseGrid } from "@/features/courses/components/CourseGrid";
import type { CourseDTO } from "@/features/courses/types/course.types";

function ExploreCoursesContent() {
  const searchParams = useSearchParams();
  const initialLang = searchParams.get("language") || "All";

  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState(initialLang);
  const [courseType, setCourseType] = useState("All");
  const [level, setLevel] = useState("All");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "title">("featured");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "9",
      });
      if (search.trim()) params.set("search", search.trim());
      if (language !== "All") params.set("language", language);
      if (courseType !== "All") params.set("courseType", courseType);
      if (level !== "All") params.set("level", level);
      if (maxPrice) params.set("maxPrice", maxPrice);

      const res = await fetch(`/api/courses?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCourses(data.courses || []);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error("Failed to load courses:", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, language, courseType, level, maxPrice]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        void loadCourses();
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadCourses]);

  const resetFilters = () => {
    setSearch("");
    setLanguage("All");
    setCourseType("All");
    setLevel("All");
    setMaxPrice("");
    setPage(1);
  };

  const sortedCourses = React.useMemo(() => {
    const copy = [...courses];
    if (sortBy === "price_asc") copy.sort((a, b) => a.basePrice - b.basePrice);
    else if (sortBy === "price_desc") copy.sort((a, b) => b.basePrice - a.basePrice);
    else if (sortBy === "title") copy.sort((a, b) => a.title.localeCompare(b.title));
    return copy;
  }, [courses, sortBy]);

  return (
    <div className="space-y-6">
      <StudentPageHeader
        title="Explore Courses"
        description="Discover live small-cohort language programs and exam preparation tracks."
        actions={
          <Link
            href="/student/my-courses"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#09265D] text-xs font-semibold"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#2458CC]" />
            My Courses
          </Link>
        }
      />

      <CourseFilters
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        language={language}
        onLanguageChange={(v) => {
          setPage(1);
          setLanguage(v);
        }}
        courseType={courseType}
        onCourseTypeChange={(v) => {
          setPage(1);
          setCourseType(v);
        }}
        level={level}
        onLevelChange={(v) => {
          setPage(1);
          setLevel(v);
        }}
        maxPrice={maxPrice}
        onMaxPriceChange={(v) => {
          setPage(1);
          setMaxPrice(v);
        }}
        onReset={resetFilters}
      />

      <div className="flex justify-end">
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600"
        >
          <option value="featured">Sort: Featured</option>
          <option value="title">Sort: Title (A–Z)</option>
          <option value="price_asc">Sort: Price (Low to High)</option>
          <option value="price_desc">Sort: Price (High to Low)</option>
        </select>
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : (
        <CourseGrid courses={sortedCourses} onResetFilters={resetFilters} />
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-2 rounded-xl border border-slate-200 bg-white disabled:opacity-50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="p-2 rounded-xl border border-slate-200 bg-white disabled:opacity-50 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function StudentExploreCoursesPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#2458CC] mx-auto" />
        </div>
      }
    >
      <ExploreCoursesContent />
    </Suspense>
  );
}
