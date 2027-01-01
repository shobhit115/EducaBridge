"use client";

import React, { useState, useEffect, useCallback, useRef, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Edit3,
  Loader2,
  Eye,
  Clock,
  Calendar,
  Award,
  BookOpen,
  GraduationCap,
} from "lucide-react";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { BatchCard } from "@/features/batches/components/BatchCard";
import { BatchForm } from "@/features/batches/components/BatchForm";
import { CoursePreviewModal } from "@/features/courses/components/CoursePreviewModal";
import { getLanguageVisual } from "@/features/courses/constants/language-visuals";
import {
  calculateWeeklyHours,
  formatDurationLabel,
  formatPriceINR,
  formatWeeklyHours,
} from "@/features/courses/utils/course-metrics";
import type { CourseDTO } from "@/features/courses/types/course.types";
import type { BatchDTO } from "@/features/batches/types/batch.types";

interface TeacherOption {
  id: string;
  full_name: string;
  email: string;
}

export default function AdminCourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const batchDialogRef = useRef<HTMLDialogElement>(null);

  const [course, setCourse] = useState<CourseDTO | null>(null);
  const [batches, setBatches] = useState<BatchDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<BatchDTO | null>(null);
  const [batchFilter, setBatchFilter] = useState<"all" | "open" | "closed">("all");
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, tRes] = await Promise.all([
        fetch(`/api/admin/courses/${id}`),
        fetch("/api/admin/list-teachers"),
      ]);

      if (cRes.ok) {
        const cData = await cRes.json();
        setCourse(cData.course);
        setBatches(cData.batches || []);
      }

      if (tRes.ok) {
        const tData = await tRes.json();
        setTeachers(tData.teachers || []);
      }
    } catch (err) {
      console.error("Failed to load course details:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        void loadData();
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadData]);

  useEffect(() => {
    const dialog = batchDialogRef.current;
    if (!dialog) return;
    if (showBatchModal) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [showBatchModal]);

  const closeBatchModal = () => {
    setShowBatchModal(false);
    setEditingBatch(null);
  };

  const openCreateBatchModal = () => {
    setEditingBatch(null);
    setShowBatchModal(true);
  };

  const openEditBatchModal = (batch: BatchDTO) => {
    setEditingBatch(batch);
    setShowBatchModal(true);
  };

  const handleToggleBatchStatus = async (batch: BatchDTO, nextStatus: BatchDTO["status"]) => {
    const res = await fetch(`/api/admin/batches/${batch.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error || "Could not update batch status.");
      return;
    }
    loadData();
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm font-bold text-[#09265D]">Course not found.</p>
        <Link href="/admin/courses" className="text-xs font-semibold text-[#2458CC] underline">
          Back to Courses
        </Link>
      </div>
    );
  }

  const visual = getLanguageVisual(course.language, course.title);
  const weeklyHours = calculateWeeklyHours(course.classesPerWeek, course.classDuration);
  const isExam = course.courseType === "Exam Preparation";
  const courseDurationWeeks =
    course.durationUnit === "months"
      ? course.courseDuration * 4
      : course.durationUnit === "weeks"
      ? course.courseDuration
      : Math.max(
          1,
          Math.ceil(
            course.courseDuration / Math.max(1, weeklyHours || 1)
          )
        );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/courses"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#09265D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Courses
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#2458CC]/25 bg-[#F2F6FF] hover:bg-[#E3ECFF] text-xs font-bold text-[#2458CC] transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview as Student
          </button>
          <Link
            href={`/admin/courses/${course.id}/edit`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#09265D]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Course
          </Link>
        </div>
      </div>

      {/* Course Overview Banner */}
      <div
        className={`${visual.cardBg} rounded-3xl border border-slate-200/85 p-6 shadow-2xs space-y-5 overflow-clip`}
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-3 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={course.status} />
              <span className={`text-xs font-extrabold uppercase tracking-wider ${visual.accentText}`}>
                {course.language} · {course.level}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 border border-slate-200/80 text-xs font-semibold text-slate-700">
                {isExam ? (
                  <Award className="w-3 h-3 text-[#2458CC]" />
                ) : (
                  <BookOpen className="w-3 h-3 text-[#2458CC]" />
                )}
                {course.courseType}
              </span>
              {isExam && course.examType && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#09265D] text-white text-xs font-bold">
                  {course.examType}
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight">
              {course.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
              {course.shortDescription}
            </p>
          </div>

          {visual.symbolSrc && (
            <div className="w-24 sm:w-28 shrink-0 self-end -mb-2 hidden sm:flex justify-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={visual.symbolSrc}
                alt=""
                width={112}
                height={112}
                className="w-full h-24 sm:h-28 object-contain object-bottom"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-2xl bg-white/90 border border-slate-200/70">
            <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#2458CC]" /> Duration
            </p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {formatDurationLabel(course.courseDuration, course.durationUnit)}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-white/90 border border-slate-200/70">
            <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#2458CC]" /> Cadence
            </p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {course.classesPerWeek}×/wk · {course.classDuration}m
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-white/90 border border-slate-200/70">
            <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-[#2458CC]" /> Weekly Time
            </p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {formatWeeklyHours(weeklyHours)}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-white/90 border border-slate-200/70">
            <p className="text-[11px] font-bold text-slate-500">Course Fee</p>
            <p className="text-sm font-black text-[#09265D] mt-0.5">
              {formatPriceINR(course.basePrice)}
              {course.registrationFee ? (
                <span className="text-[11px] font-semibold text-slate-500">
                  {" "}
                  + {formatPriceINR(course.registrationFee)}
                </span>
              ) : null}
            </p>
          </div>
        </div>
      </div>

      {/* Batch Management Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#09265D]">Batch Management</h2>
            <p className="text-xs text-slate-500">
              Create cohorts with locked course duration, weekly cadence, and fee. Configure start dates, weekdays, teachers, and meeting links.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateBatchModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Batch
          </button>
        </div>

        {batches.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            <p className="text-sm font-bold text-[#09265D]">No batches created yet</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Until an open batch with available seats exists, this course displays as{" "}
              <strong>Coming Soon</strong> to students.
            </p>
            <button
              type="button"
              onClick={openCreateBatchModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create First Batch
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Batch Status Filter Tabs: All / Open / Closed */}
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter batches by status">
              {[
                { key: "all" as const, label: "All Batches", count: batches.length },
                {
                  key: "open" as const,
                  label: "Open",
                  count: batches.filter((b) => b.status === "open").length,
                },
                {
                  key: "closed" as const,
                  label: "Closed",
                  count: batches.filter((b) => b.status !== "open").length,
                },
              ].map((tab) => {
                const active = batchFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setBatchFilter(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#09265D] border-[#09265D] text-white"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {(() => {
              const visibleBatches = batches.filter((b) => {
                if (batchFilter === "open") return b.status === "open";
                if (batchFilter === "closed") return b.status !== "open";
                return true;
              });
              if (visibleBatches.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                    No {batchFilter} batches found for this course.
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {visibleBatches.map((batch) => (
                    <BatchCard
                      key={batch.id}
                      batch={batch}
                      canOpenEnrolment={course.status === "published"}
                      onEdit={openEditBatchModal}
                      onToggleStatus={handleToggleBatchStatus}
                    />
                  ))}
                </div>
              );
            })()}
          </div>
        )}
      </section>

      {/* Pop-up Modal for Create / Edit Batch */}
      <dialog
        ref={batchDialogRef}
        aria-label={editingBatch ? `Edit ${editingBatch.batchName}` : "Create Batch"}
        onCancel={(e) => {
          e.preventDefault();
          closeBatchModal();
        }}
        onClose={() => {
          if (showBatchModal) closeBatchModal();
        }}
        className="eb-preview-dialog m-auto w-[min(96vw,960px)] max-h-[92vh] rounded-3xl bg-white p-0 shadow-2xl border border-slate-200/80 open:flex open:flex-col overflow-hidden"
      >
        <div className="overflow-y-auto p-5 sm:p-7 flex-1">
          {showBatchModal && (
            <BatchForm
              key={editingBatch ? editingBatch.id : "new-batch"}
              courseId={course.id}
              courseTitle={course.title}
              courseStatus={course.status}
              defaultDurationWeeks={courseDurationWeeks}
              defaultSessionsPerWeek={course.classesPerWeek}
              defaultSessionDuration={course.classDuration}
              defaultCourseFee={course.basePrice}
              teachers={teachers}
              initialBatch={editingBatch}
              onSuccess={() => {
                closeBatchModal();
                loadData();
              }}
              onCancel={closeBatchModal}
            />
          )}
        </div>
      </dialog>

      <CoursePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        course={course}
        batches={batches}
      />
    </div>
  );
}
