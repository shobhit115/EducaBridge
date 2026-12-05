"use client";

import React, { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Edit3, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { BatchCard } from "@/features/batches/components/BatchCard";
import { BatchForm } from "@/features/batches/components/BatchForm";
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

  const [course, setCourse] = useState<CourseDTO | null>(null);
  const [batches, setBatches] = useState<BatchDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBatchForm, setShowBatchForm] = useState(false);
  const [editingBatch, setEditingBatch] = useState<BatchDTO | null>(null);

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
    loadData();
  }, [loadData]);

  const handleToggleBatchStatus = async (batch: BatchDTO, nextStatus: BatchDTO["status"]) => {
    await fetch(`/api/admin/batches/${batch.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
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
        <Link
          href={`/admin/courses/${course.id}/edit`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#09265D]"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit Course
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <StatusBadge status={course.status} />
            <span className="text-xs font-semibold text-[#2458CC]">
              {course.language} • {course.courseType} • {course.level}
            </span>
          </div>
          <span className="text-lg font-bold text-[#09265D]">
            ₹{course.basePrice.toLocaleString("en-IN")}
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">{course.title}</h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{course.shortDescription}</p>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#09265D]">Batch Management</h2>
            <p className="text-xs text-slate-500">
              Create and manage cohorts, schedules, teachers, seat capacity, and pricing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingBatch(null);
              setShowBatchForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Batch
          </button>
        </div>

        {showBatchForm && (
          <BatchForm
            courseId={course.id}
            teachers={teachers}
            initialBatch={editingBatch}
            onSuccess={() => {
              setShowBatchForm(false);
              setEditingBatch(null);
              loadData();
            }}
            onCancel={() => {
              setShowBatchForm(false);
              setEditingBatch(null);
            }}
          />
        )}

        {batches.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200/80 p-10 text-center space-y-2">
            <p className="text-sm font-bold text-[#09265D]">No batches created yet</p>
            <p className="text-xs text-slate-500">
              Create a batch and set its status to &ldquo;Open for Enrolment&rdquo; so students can enrol.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {batches.map((batch) => (
              <BatchCard
                key={batch.id}
                batch={batch}
                onEdit={(b) => {
                  setEditingBatch(b);
                  setShowBatchForm(true);
                }}
                onToggleStatus={handleToggleBatchStatus}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
