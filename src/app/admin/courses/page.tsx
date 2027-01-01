"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  Eye,
  Edit3,
  Archive,
  Send,
  Globe2,
  BookOpen,
  CheckCircle2,
  FileEdit,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Clock,
  Award,
  Layers,
  Star,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { TableSkeleton } from "@/components/admin/shared/LoadingSkeleton";
import { EmptyState } from "@/components/admin/shared/EmptyState";
import { ConfirmDialog } from "@/components/admin/shared/ConfirmDialog";
import { CourseFilters } from "@/features/courses/components/CourseFilters";
import { CoursePreviewModal } from "@/features/courses/components/CoursePreviewModal";
import { getLanguageVisual } from "@/features/courses/constants/language-visuals";
import {
  calculateWeeklyHours,
  formatDurationLabel,
  formatPriceINR,
  formatWeeklyHours,
} from "@/features/courses/utils/course-metrics";
import type { CourseDTO, CourseStatus } from "@/features/courses/types/course.types";

interface StatusCounts {
  total: number;
  published: number;
  draft: number;
  archived: number;
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [statusCounts, setStatusCounts] = useState<StatusCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("All");
  const [courseType, setCourseType] = useState("All");
  const [level, setLevel] = useState("All");
  const [status, setStatus] = useState("All");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "title">("newest");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatching, setTotalMatching] = useState(0);
  const [archiveTarget, setArchiveTarget] = useState<CourseDTO | null>(null);
  const [previewTarget, setPreviewTarget] = useState<CourseDTO | null>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
      });
      if (search.trim()) params.set("search", search.trim());
      if (language !== "All") params.set("language", language);
      if (courseType !== "All") params.set("courseType", courseType);
      if (level !== "All") params.set("level", level);
      if (status !== "All") params.set("status", status);

      const res = await fetch(`/api/admin/courses?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCourses(data.courses || []);
        setTotalPages(data.totalPages || 1);
        setTotalMatching(data.total ?? (data.courses?.length || 0));
        if (data.statusCounts) {
          setStatusCounts(data.statusCounts);
        }
      } else {
        toast.error("Failed to load courses.");
      }
    } catch (err) {
      console.error("Failed to load admin courses:", err);
      toast.error("Network error while loading courses.");
    } finally {
      setLoading(false);
    }
  }, [page, search, language, courseType, level, status]);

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

  const sortedCourses = useMemo(() => {
    const copy = [...courses];
    if (sortBy === "price_asc") copy.sort((a, b) => a.basePrice - b.basePrice);
    else if (sortBy === "price_desc") copy.sort((a, b) => b.basePrice - a.basePrice);
    else if (sortBy === "title") copy.sort((a, b) => a.title.localeCompare(b.title));
    return copy;
  }, [courses, sortBy]);

  const summary = useMemo(() => {
    if (statusCounts) return statusCounts;
    return {
      total: courses.length,
      published: courses.filter((c) => c.status === "published").length,
      draft: courses.filter((c) => c.status === "draft").length,
      archived: courses.filter((c) => c.status === "archived").length,
    };
  }, [courses, statusCounts]);

  const resetFilters = () => {
    setSearch("");
    setLanguage("All");
    setCourseType("All");
    setLevel("All");
    setStatus("All");
    setPage(1);
  };

  const handleStatusChange = async (courseId: string, nextStatus: CourseStatus) => {
    try {
      const res = await fetch(`/api/admin/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        toast.success(
          nextStatus === "published" ? "Course published." : "Course moved to draft."
        );
        loadCourses();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || "Could not update course status.");
      }
    } catch {
      toast.error("Network error while updating course status.");
    }
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    try {
      const res = await fetch(`/api/admin/courses/${archiveTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.success(
          data.action === "deleted" ? "Course deleted." : "Course archived."
        );
      } else {
        toast.error("Could not archive course.");
      }
    } catch {
      toast.error("Network error while archiving course.");
    } finally {
      setArchiveTarget(null);
      loadCourses();
    }
  };

  const renderAdminCard = (course: CourseDTO) => {
    const visual = getLanguageVisual(course.language, course.title);
    const weeklyHours = calculateWeeklyHours(course.classesPerWeek, course.classDuration);
    const isExam = course.courseType === "Exam Preparation";

    return (
      <article
        key={course.id}
        className="group bg-white rounded-2xl border border-slate-200/85 hover:border-[#2458CC]/35 shadow-2xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col"
      >
        {/* Top Accent Banner */}
        <div
          className={`${visual.cardBg} px-4 pt-4 pb-3 border-b border-slate-200/70 flex items-start justify-between gap-3`}
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={course.status} />
              {course.isFeatured && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold">
                  <Star className="w-2.5 h-2.5 fill-amber-400" /> Featured
                </span>
              )}
            </div>
            <p className={`text-[11px] font-extrabold uppercase tracking-wider ${visual.accentText}`}>
              {course.language} · {course.level}
            </p>
          </div>

          <div className="w-12 h-12 rounded-xl bg-white/80 border border-slate-200/70 p-1.5 flex items-center justify-center shrink-0">
            {visual.symbolSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={visual.symbolSrc}
                alt=""
                width={40}
                height={40}
                className="w-full h-full object-contain"
              />
            ) : (
              <Globe2 className="w-5 h-5 text-[#2458CC]" />
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-4 flex-1 flex flex-col gap-3">
          <div className="space-y-1">
            <Link
              href={`/admin/courses/${course.id}`}
              className="text-sm sm:text-base font-extrabold text-[#09265D] hover:text-[#2458CC] transition-colors line-clamp-2 leading-snug"
            >
              {course.title}
            </Link>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                {isExam ? (
                  <Award className="w-3 h-3 text-[#2458CC]" />
                ) : (
                  <BookOpen className="w-3 h-3 text-[#2458CC]" />
                )}
                {course.courseType}
              </span>
              {isExam && course.examType && (
                <span className="px-2 py-0.5 rounded-full bg-[#F2F6FF] text-[#09265D] text-[10px] font-bold">
                  {course.examType}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <p className="text-[10px] font-semibold text-slate-400 uppercase flex items-center gap-1">
                <Clock className="w-3 h-3" /> Duration
              </p>
              <p className="font-bold text-[#09265D] mt-0.5">
                {formatDurationLabel(course.courseDuration, course.durationUnit)}
              </p>
              {weeklyHours > 0 && (
                <p className="text-[10px] text-slate-500">{formatWeeklyHours(weeklyHours)}</p>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <p className="text-[10px] font-semibold text-slate-400 uppercase flex items-center gap-1">
                <Layers className="w-3 h-3" /> Batches
              </p>
              <p className="font-bold text-[#09265D] mt-0.5">
                {course.batchCount ?? 0} total
              </p>
              <p className="text-[10px] text-slate-500">
                {course.openBatchCount ?? 0} open
              </p>
            </div>
          </div>

          <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase">Fee</p>
              <p className="text-base font-black text-[#09265D]">
                {formatPriceINR(course.basePrice)}
              </p>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPreviewTarget(course)}
                title="Preview as Student"
                aria-label={`Preview ${course.title}`}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF] cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
              <Link
                href={`/admin/courses/${course.id}/edit`}
                title="Edit Course"
                aria-label={`Edit ${course.title}`}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF]"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </Link>
              <Link
                href={`/admin/courses/${course.id}`}
                className="px-3 py-1.5 rounded-lg bg-[#09265D] hover:bg-[#2458CC] text-white text-[11px] font-bold transition-colors"
              >
                Manage
              </Link>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses Management"
        description="Create, preview, edit, publish, and organize academy courses and their cohorts."
        actions={
          <Link
            href="/admin/courses/create"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Course
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Courses" value={summary.total} icon={BookOpen} loading={loading} />
        <StatCard label="Published" value={summary.published} icon={CheckCircle2} loading={loading} />
        <StatCard label="Drafts" value={summary.draft} icon={FileEdit} loading={loading} />
        <StatCard label="Archived" value={summary.archived} icon={Archive} loading={loading} />
      </div>

      <div className="space-y-3">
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
          status={status}
          onStatusChange={(v) => {
            setPage(1);
            setStatus(v);
          }}
          onReset={resetFilters}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-slate-500">
            {loading
              ? "Loading courses…"
              : `Showing ${sortedCourses.length} of ${totalMatching} ${
                  totalMatching === 1 ? "course" : "courses"
                }`}
          </p>

          <div className="flex items-center gap-2.5">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort courses"
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/25 cursor-pointer"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="title">Sort: Title (A–Z)</option>
              <option value="price_asc">Sort: Price (Low to High)</option>
              <option value="price_desc">Sort: Price (High to Low)</option>
            </select>

            <div className="hidden md:inline-flex items-center p-0.5 rounded-xl border border-slate-200 bg-white">
              <button
                type="button"
                aria-label="Table view"
                aria-pressed={viewMode === "table"}
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "table"
                    ? "bg-[#F2F6FF] text-[#2458CC]"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[#F2F6FF] text-[#2458CC]"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : sortedCourses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses found"
          description="Launch your first language course with our step-by-step wizard or clear your current filters."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {(search || language !== "All" || courseType !== "All" || level !== "All" || status !== "All") && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <Link
                href="/admin/courses/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold transition-colors"
              >
                <Plus className="w-4 h-4" /> Create Course
              </Link>
            </div>
          }
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {sortedCourses.map(renderAdminCard)}
        </div>
      ) : (
        <>
          {/* Mobile / Small Tablet Card Fallback */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
            {sortedCourses.map(renderAdminCard)}
          </div>

          {/* Desktop Responsive Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200/85 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    <th className="py-3.5 px-4">Course</th>
                    <th className="py-3.5 px-4">Language</th>
                    <th className="py-3.5 px-4">Type &amp; Level</th>
                    <th className="py-3.5 px-4">Duration</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4">Batches</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {sortedCourses.map((course) => {
                    const visual = getLanguageVisual(course.language, course.title);
                    const weeklyHours = calculateWeeklyHours(
                      course.classesPerWeek,
                      course.classDuration
                    );
                    const isExam = course.courseType === "Exam Preparation";

                    return (
                      <tr key={course.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-11 h-11 rounded-xl ${visual.cardBg} border border-slate-200/80 overflow-hidden shrink-0 flex items-center justify-center p-1 text-[#2458CC]`}
                            >
                              {visual.symbolSrc ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={visual.symbolSrc}
                                  alt=""
                                  width={36}
                                  height={36}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Globe2 className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/admin/courses/${course.id}`}
                                className="font-bold text-[#09265D] hover:text-[#2458CC] truncate block max-w-60 transition-colors"
                              >
                                {course.title}
                              </Link>
                              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <span>{new Date(course.createdAt).toLocaleDateString()}</span>
                                {course.isFeatured && (
                                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                                    <Star className="w-2.5 h-2.5 fill-amber-400" /> Featured
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-extrabold uppercase tracking-wide ${visual.accentText}`}
                          >
                            {course.language}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-700">
                              {course.level}
                            </span>
                            {isExam && course.examType && (
                              <span className="px-2 py-0.5 rounded-full bg-[#F2F6FF] text-[#09265D] text-[10px] font-bold">
                                {course.examType}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">{course.courseType}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-bold text-[#09265D]">
                            {formatDurationLabel(course.courseDuration, course.durationUnit)}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {weeklyHours > 0
                              ? `${course.classesPerWeek}×/wk · ${formatWeeklyHours(weeklyHours)}`
                              : "—"}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-extrabold text-[#09265D] whitespace-nowrap">
                          {formatPriceINR(course.basePrice)}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-bold text-slate-700">
                            {course.batchCount ?? 0} total
                          </p>
                          <p
                            className={`text-[11px] font-semibold ${
                              (course.openBatchCount ?? 0) > 0
                                ? "text-emerald-600"
                                : "text-slate-400"
                            }`}
                          >
                            {course.openBatchCount ?? 0} open
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={course.status} />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewTarget(course)}
                              title="Preview as Student"
                              aria-label={`Preview ${course.title}`}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <Link
                              href={`/admin/courses/${course.id}`}
                              title="View & Manage Batches"
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#09265D] hover:border-[#2458CC]/40 hover:bg-[#F2F6FF]"
                            >
                              Batches
                            </Link>
                            <Link
                              href={`/admin/courses/${course.id}/edit`}
                              title="Edit Course"
                              aria-label={`Edit ${course.title}`}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF]"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Link>
                            {course.status !== "published" ? (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(course.id, "published")}
                                title="Publish Course"
                                aria-label={`Publish ${course.title}`}
                                className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(course.id, "draft")}
                                className="px-2 py-1 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 text-[11px] font-semibold cursor-pointer"
                              >
                                Unpublish
                              </button>
                            )}
                            {course.status !== "archived" && (
                              <button
                                type="button"
                                onClick={() => setArchiveTarget(course)}
                                title="Archive Course"
                                aria-label={`Archive ${course.title}`}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="Next page"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive Course"
        message={`Archive "${archiveTarget?.title}"? Students with active enrolments retain access, and the course will no longer appear in Explore Courses.`}
        confirmLabel="Archive Course"
        danger
        onConfirm={confirmArchive}
        onCancel={() => setArchiveTarget(null)}
      />

      {previewTarget && (
        <CoursePreviewModal
          open={Boolean(previewTarget)}
          onClose={() => setPreviewTarget(null)}
          course={previewTarget}
        />
      )}
    </div>
  );
}
