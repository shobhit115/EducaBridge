"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Layers,
  Plus,
  Search,
  Users,
  Edit3,
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  Ban,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { TableSkeleton } from "@/components/admin/shared/LoadingSkeleton";
import { EmptyState } from "@/components/admin/shared/EmptyState";
import { BatchForm } from "@/features/batches/components/BatchForm";
import { toast } from "@/lib/toast";
import type { BatchDTO } from "@/features/batches/types/batch.types";
import type { CourseDTO } from "@/features/courses/types/course.types";

interface AdminBatchRow extends BatchDTO {
  courseTitle?: string;
}

interface TeacherOption {
  id: string;
  full_name: string;
  email: string;
}

interface BatchStudentItem {
  student_id: string;
  enrolled_at: string;
  student: {
    id: string;
    full_name: string;
    email: string;
    phone?: string;
  };
}

interface AdminSessionItem {
  id: string;
  batchId: string;
  title: string;
  topic: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingUrl: string;
  status: string;
}

export default function AdminBatchesPage() {
  const [batches, setBatches] = useState<AdminBatchRow[]>([]);
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [summary, setSummary] = useState({ total: 0, open: 0, ongoing: 0, completed: 0, full: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [teacherFilter, setTeacherFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalCourseId, setModalCourseId] = useState<string>("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<AdminBatchRow | null>(null);
  const [viewStudentsBatch, setViewStudentsBatch] = useState<AdminBatchRow | null>(null);
  const [batchStudents, setBatchStudents] = useState<BatchStudentItem[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [sessionsBatch, setSessionsBatch] = useState<AdminBatchRow | null>(null);
  const [batchSessions, setBatchSessions] = useState<AdminSessionItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [newSessTitle, setNewSessTitle] = useState("");
  const [newSessAt, setNewSessAt] = useState("");
  const [newSessDuration, setNewSessDuration] = useState(60);
  const [sessSaving, setSessSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, cRes, tRes] = await Promise.all([
        fetch("/api/admin/batches"),
        fetch("/api/admin/courses?limit=50"),
        fetch("/api/admin/list-teachers"),
      ]);
      if (bRes.ok) {
        const bData = await bRes.json();
        setBatches(bData.batches || []);
        if (bData.summary) setSummary(bData.summary);
      }
      if (cRes.ok) {
        const cData = await cRes.json();
        const list: CourseDTO[] = cData.courses || [];
        setCourses(list);
        if (list.length > 0 && !modalCourseId) setModalCourseId(list[0].id);
      }
      if (tRes.ok) {
        const tData = await tRes.json();
        setTeachers(tData.teachers || []);
      }
    } finally {
      setLoading(false);
    }
  }, [modalCourseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (courseFilter !== "All" && b.courseId !== courseFilter) return false;
      if (teacherFilter !== "All" && b.teacherId !== teacherFilter) return false;
      if (statusFilter !== "All" && b.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          b.batchName.toLowerCase().includes(q) ||
          b.batchCode.toLowerCase().includes(q) ||
          (b.courseTitle || "").toLowerCase().includes(q) ||
          (b.teacher?.fullName || "").toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [batches, courseFilter, teacherFilter, statusFilter, search]);

  const openStudentsModal = async (batch: AdminBatchRow) => {
    setViewStudentsBatch(batch);
    setStudentsLoading(true);
    try {
      const res = await fetch(`/api/admin/batch-students?batchId=${encodeURIComponent(batch.id)}`);
      if (res.ok) {
        const data = await res.json();
        setBatchStudents(data.students || []);
      }
    } finally {
      setStudentsLoading(false);
    }
  };

  const openSessionsModal = async (batch: AdminBatchRow) => {
    setSessionsBatch(batch);
    setSessionsLoading(true);
    try {
      const res = await fetch(`/api/admin/sessions?batchId=${encodeURIComponent(batch.id)}`);
      if (res.ok) {
        const data = await res.json();
        setBatchSessions(data.sessions || []);
      }
    } finally {
      setSessionsLoading(false);
    }
  };

  const handleCreateAdminSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionsBatch || !newSessTitle.trim() || !newSessAt) return;
    setSessSaving(true);
    try {
      const res = await fetch("/api/admin/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: sessionsBatch.id,
          title: newSessTitle.trim(),
          scheduledAt: new Date(newSessAt).toISOString(),
          durationMinutes: Number(newSessDuration),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to create session.");
        return;
      }
      setNewSessTitle("");
      setNewSessAt("");
      toast.success("Class session added.");
      openSessionsModal(sessionsBatch);
    } catch {
      toast.error("Network error creating session.");
    } finally {
      setSessSaving(false);
    }
  };

  const handleCancelAdminSession = async (sessionId: string) => {
    if (!sessionsBatch) return;
    setSessSaving(true);
    try {
      const res = await fetch("/api/admin/sessions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, status: "cancelled" }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Failed to cancel session.");
        return;
      }
      toast.success("Class session cancelled.");
      openSessionsModal(sessionsBatch);
    } catch {
      toast.error("Network error cancelling session.");
    } finally {
      setSessSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batches Management"
        description="Manage course cohorts, schedules, assigned instructors, and seat capacity."
        actions={
          <button
            type="button"
            disabled={courses.length === 0}
            onClick={() => {
              setEditingBatch(null);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Batch
          </button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Total Batches" value={summary.total} icon={Layers} loading={loading} />
        <StatCard label="Open for Enrolment" value={summary.open} icon={CheckCircle2} loading={loading} />
        <StatCard label="Ongoing" value={summary.ongoing} icon={Clock} loading={loading} />
        <StatCard label="Completed" value={summary.completed} icon={Users} loading={loading} />
        <StatCard label="Full Batches" value={summary.full} icon={AlertCircle} loading={loading} />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batch, code, or course…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm"
          />
        </div>
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
        >
          <option value="All">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
        >
          <option value="All">All Teachers</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.full_name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="open">Open</option>
          <option value="upcoming">Upcoming</option>
          <option value="ongoing">Ongoing</option>
          <option value="full">Full</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : filteredBatches.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No batches found"
          description="Create a batch inside a course or adjust your filters."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Teacher</th>
                  <th className="py-3 px-4">Schedule & Dates</th>
                  <th className="py-3 px-4">Capacity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredBatches.map((b) => {
                  const pct = b.capacity > 0 ? Math.min(100, Math.round((b.enrolledCount / b.capacity) * 100)) : 0;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4">
                        <Link
                          href={`/admin/batches/${b.id}`}
                          className="font-bold text-[#09265D] hover:text-[#2458CC] hover:underline"
                        >
                          {b.batchName}
                        </Link>
                        <p className="font-mono text-[11px] text-[#2458CC]">{b.batchCode}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">
                        {b.courseTitle || `${b.language} ${b.level}`}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {b.teacher ? b.teacher.fullName : "Unassigned"}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <p>{b.schedule}</p>
                        <p className="text-[11px] text-slate-400">{b.classTimings}</p>
                      </td>
                      <td className="py-3 px-4 min-w-32">
                        <div className="flex justify-between text-[11px] font-semibold mb-1">
                          <span>{b.enrolledCount}/{b.capacity}</span>
                          <span className="text-slate-400">{b.availableSeats} left</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-[#2458CC] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openSessionsModal(b)}
                            title="Manage Class Sessions"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF] cursor-pointer"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openStudentsModal(b)}
                            title="View Enrolled Students"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF] cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBatch(b);
                              setModalCourseId(b.courseId || courses[0]?.id || "");
                              setShowCreateModal(true);
                            }}
                            title="Edit Batch"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Create / Edit Batch Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#09265D]">
                {editingBatch ? `Edit ${editingBatch.batchName}` : "Create New Batch"}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!editingBatch && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Select Course *</label>
                <select
                  value={modalCourseId}
                  onChange={(e) => setModalCourseId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {modalCourseId && (
              <BatchForm
                courseId={modalCourseId}
                courseTitle={courses.find((c) => c.id === modalCourseId)?.title}
                teachers={teachers}
                initialBatch={editingBatch}
                onSuccess={() => {
                  setShowCreateModal(false);
                  setEditingBatch(null);
                  loadData();
                }}
                onCancel={() => {
                  setShowCreateModal(false);
                  setEditingBatch(null);
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* View Batch Students Modal */}
      {viewStudentsBatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#09265D]">
                  Students in {viewStudentsBatch.batchName}
                </h3>
                <p className="text-xs text-slate-500">{viewStudentsBatch.batchCode}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewStudentsBatch(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {studentsLoading ? (
              <p className="text-xs text-slate-500 py-6 text-center">Loading enrolled students…</p>
            ) : batchStudents.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No students enrolled in this batch yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {batchStudents.map((s) => (
                  <div key={s.student_id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#09265D]">{s.student.full_name}</p>
                      <p className="text-slate-500">{s.student.email}</p>
                    </div>
                    <span className="text-slate-400">
                      {new Date(s.enrolled_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Batch Class Sessions Modal */}
      {sessionsBatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-5 space-y-4 shadow-xl max-h-[85vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#09265D]">
                  Class Sessions — {sessionsBatch.batchName}
                </h3>
                <p className="text-[11px] text-slate-500">{sessionsBatch.batchCode}</p>
              </div>
              <button
                type="button"
                onClick={() => setSessionsBatch(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateAdminSession}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/80"
            >
              <input
                type="text"
                required
                value={newSessTitle}
                onChange={(e) => setNewSessTitle(e.target.value)}
                placeholder="New session title..."
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 bg-white"
              />
              <input
                type="datetime-local"
                required
                value={newSessAt}
                onChange={(e) => setNewSessAt(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
              />
              <button
                type="submit"
                disabled={sessSaving}
                className="px-3 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {sessSaving ? "Saving…" : "Add Session"}
              </button>
            </form>

            {sessionsLoading ? (
              <p className="text-slate-500 py-6 text-center">Loading sessions…</p>
            ) : batchSessions.length === 0 ? (
              <p className="text-slate-500 py-6 text-center">No sessions scheduled yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {batchSessions.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#09265D]">{s.title}</span>
                        <StatusBadge status={s.status} />
                      </div>
                      <p className="text-slate-500 mt-0.5">
                        {new Date(s.scheduledAt).toLocaleString()} ({s.durationMinutes} min)
                      </p>
                    </div>
                    {s.status !== "cancelled" && s.status !== "completed" && (
                      <button
                        type="button"
                        disabled={sessSaving}
                        onClick={() => handleCancelAdminSession(s.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold cursor-pointer"
                      >
                        <Ban className="w-3 h-3" />
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
