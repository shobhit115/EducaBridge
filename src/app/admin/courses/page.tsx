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
} from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { TableSkeleton } from "@/components/admin/shared/LoadingSkeleton";
import { EmptyState } from "@/components/admin/shared/EmptyState";
import { ConfirmDialog } from "@/components/admin/shared/ConfirmDialog";
import { CourseFilters } from "@/features/courses/components/CourseFilters";
import { getLanguageVisual } from "@/features/courses/constants/language-visuals";
import type { CourseDTO, CourseStatus } from "@/features/courses/types/course.types";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("All");
  const [courseType, setCourseType] = useState("All");
  const [level, setLevel] = useState("All");
  const [status, setStatus] = useState("All");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "title">("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [archiveTarget, setArchiveTarget] = useState<CourseDTO | null>(null);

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
      }
    } catch (err) {
      console.error("Failed to load admin courses:", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, language, courseType, level, status]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const sortedCourses = useMemo(() => {
    const copy = [...courses];
    if (sortBy === "price_asc") copy.sort((a, b) => a.basePrice - b.basePrice);
    else if (sortBy === "price_desc") copy.sort((a, b) => b.basePrice - a.basePrice);
    else if (sortBy === "title") copy.sort((a, b) => a.title.localeCompare(b.title));
    return copy;
  }, [courses, sortBy]);

  const summary = useMemo(() => {
    return {
      total: courses.length,
      published: courses.filter((c) => c.status === "published").length,
      draft: courses.filter((c) => c.status === "draft").length,
      archived: courses.filter((c) => c.status === "archived").length,
    };
  }, [courses]);

  const handleStatusChange = async (courseId: string, nextStatus: CourseStatus) => {
    await fetch(`/api/admin/courses/${courseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    loadCourses();
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    await fetch(`/api/admin/courses/${archiveTarget.id}`, { method: "DELETE" });
    setArchiveTarget(null);
    loadCourses();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses Management"
        description="Create, edit, publish, and organize academy courses and their cohorts."
        actions={
          <Link
            href="/admin/courses/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold transition-colors"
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
        />

        <div className="flex justify-end">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="title">Sort: Title (A–Z)</option>
            <option value="price_asc">Sort: Price (Low to High)</option>
            <option value="price_desc">Sort: Price (High to Low)</option>
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : sortedCourses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses found"
          description="Create your first course or adjust your search and filter criteria."
          action={
            <Link
              href="/admin/courses/create"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Create Course
            </Link>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Type & Level</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Batches</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {sortedCourses.map((course) => {
                  const visual = getLanguageVisual(course.language, course.title);
                  return (
                  <tr key={course.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl ${visual.cardBg} border border-slate-200/80 overflow-hidden shrink-0 flex items-center justify-center p-1 text-[#2458CC]`}>
                          {visual.symbolSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={visual.symbolSrc}
                              alt=""
                              width={36}
                              height={36}
                              className="w-full h-full object-contain"
                            />
                          ) : course.thumbnail ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={course.thumbnail}
                              alt={course.title}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Globe2 className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#09265D] truncate max-w-56">
                            {course.title}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {new Date(course.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700">
                      {course.language}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-medium text-slate-700">{course.level}</p>
                      <p className="text-[11px] text-slate-400">{course.courseType}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-bold text-[#09265D]">
                      ₹{course.basePrice.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-600">
                      {course.batchCount ?? 0}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={course.status} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/courses/${course.id}`}
                          title="View & Manage Batches"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/admin/courses/${course.id}/edit`}
                          title="Edit Course"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Link>
                        {course.status !== "published" ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(course.id, "published")}
                            title="Publish Course"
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
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-50 cursor-pointer"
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
            className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-50 cursor-pointer"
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
    </div>
  );
}
