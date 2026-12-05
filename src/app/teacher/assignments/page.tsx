"use client";

import React, { useState, useEffect, useCallback } from "react";
import { FileText, Plus, Eye, X, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

interface SubmissionItem {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  content: string;
  fileUrl: string | null;
  score: number | null;
  feedback: string;
  status: string;
  submittedAt: string;
}

interface AssignmentRow {
  id: string;
  batchId: string;
  batchName: string;
  courseTitle: string;
  title: string;
  description: string;
  dueAt: string;
  maxScore: number;
  totalStudents: number;
  submittedCount: number;
  pendingCount: number;
  reviewedCount: number;
  submissions: SubmissionItem[];
}

export default function TeacherAssignmentsPage() {
  const [batches, setBatches] = useState<{ id: string; name: string; courseTitle: string }[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    batchId: "",
    title: "",
    description: "",
    dueAt: "",
    maxScore: "100",
    attachmentUrl: "",
  });
  const [saving, setSaving] = useState(false);

  const [reviewingAssignment, setReviewingAssignment] = useState<AssignmentRow | null>(null);
  const [activeSub, setActiveSub] = useState<SubmissionItem | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/assignments");
      if (res.ok) {
        const data = await res.json();
        setBatches(data.batches || []);
        setAssignments(data.assignments || []);
        if (data.batches?.length > 0 && !form.batchId) {
          setForm((prev) => ({ ...prev, batchId: data.batches[0].id }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [form.batchId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/teacher/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowCreate(false);
        setForm({ ...form, title: "", description: "", dueAt: "", attachmentUrl: "" });
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSub) return;
    setSaving(true);
    try {
      const res = await fetch("/api/teacher/assignments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: activeSub.id,
          score: score === "" ? null : Number(score),
          feedback,
          status: "graded",
        }),
      });
      if (res.ok) {
        setActiveSub(null);
        setReviewingAssignment(null);
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">Assignments</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Create assignments and review student submissions for your assigned batches.
          </p>
        </div>
        <button
          type="button"
          disabled={batches.length === 0}
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Assignment
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#09265D]">No assignments created yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <p className="font-bold text-[#2458CC] uppercase">
                  {a.courseTitle} • {a.batchName}
                </p>
                <h2 className="text-base font-bold text-[#09265D]">{a.title}</h2>
                <p className="text-slate-600 line-clamp-2">{a.description}</p>
                <p className="text-slate-400">
                  Due: {new Date(a.dueAt).toLocaleDateString()} • Max Score: {a.maxScore}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                <div className="p-2 rounded-lg bg-[#F5F6F8]">
                  <p className="font-bold text-[#09265D]">{a.submittedCount}</p>
                  <p className="text-[10px] text-slate-500">Submitted</p>
                </div>
                <div className="p-2 rounded-lg bg-[#F5F6F8]">
                  <p className="font-bold text-[#09265D]">{a.pendingCount}</p>
                  <p className="text-[10px] text-slate-500">Pending</p>
                </div>
                <div className="p-2 rounded-lg bg-[#F5F6F8]">
                  <p className="font-bold text-[#09265D]">{a.reviewedCount}</p>
                  <p className="text-[10px] text-slate-500">Reviewed</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setReviewingAssignment(a)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold text-[#09265D] cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#2458CC]" />
                View Submissions ({a.submittedCount})
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Assignment Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-xl max-w-lg w-full p-5 space-y-4 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#09265D]">Create Assignment</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Batch *</label>
              <select
                value={form.batchId}
                onChange={(e) => setForm({ ...form, batchId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.courseTitle})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Instructions *</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Due Date *</label>
                <input
                  type="datetime-local"
                  required
                  value={form.dueAt}
                  onChange={(e) => setForm({ ...form, dueAt: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Max Score</label>
                <input
                  type="number"
                  min="1"
                  value={form.maxScore}
                  onChange={(e) => setForm({ ...form, maxScore: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
              >
                {saving ? "Creating…" : "Create Assignment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View & Review Submissions Modal */}
      {reviewingAssignment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-5 space-y-4 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#09265D]">
                Submissions — {reviewingAssignment.title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setReviewingAssignment(null);
                  setActiveSub(null);
                }}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reviewingAssignment.submissions.length === 0 ? (
              <p className="text-slate-400 py-8 text-center">No student submissions yet.</p>
            ) : (
              <div className="space-y-3">
                {reviewingAssignment.submissions.map((sub) => (
                  <div key={sub.id} className="p-4 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-[#09265D]">{sub.studentName}</p>
                        <p className="text-[11px] text-slate-400">
                          Submitted {new Date(sub.submittedAt).toLocaleString()}
                        </p>
                      </div>
                      <StatusBadge status={sub.status === "graded" ? "reviewed" : "submitted"} />
                    </div>
                    <p className="text-slate-700 bg-[#F5F6F8] p-3 rounded-lg whitespace-pre-line">
                      {sub.content}
                    </p>
                    {sub.fileUrl && (
                      <a
                        href={sub.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#2458CC] font-semibold underline block"
                      >
                        Open Student Attachment
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSub(sub);
                        setScore(sub.score !== null ? String(sub.score) : "");
                        setFeedback(sub.feedback || "");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
                    >
                      {sub.status === "graded" ? "Update Review" : "Review & Grade"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeSub && (
              <form onSubmit={handleReviewSubmit} className="p-4 rounded-xl bg-[#F2F6FF] space-y-3">
                <p className="font-bold text-[#09265D]">
                  Reviewing {activeSub.studentName}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Score (/{reviewingAssignment.maxScore})
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={reviewingAssignment.maxScore}
                      value={score}
                      onChange={(e) => setScore(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">Feedback</label>
                    <input
                      type="text"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSub(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-1.5 rounded-lg bg-[#09265D] text-white font-semibold cursor-pointer"
                  >
                    Save Review
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
