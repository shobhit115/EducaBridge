"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { FileText, Send, X, Loader2, CheckCircle2 } from "lucide-react";
import type { StudentAssignmentDTO, StudentAssignmentStatus } from "@/features/student/types/student.types";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { EmptyState } from "@/components/student/shared/EmptyState";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState<StudentAssignmentDTO[]>([]);
  const [filter, setFilter] = useState<"all" | StudentAssignmentStatus>("all");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<StudentAssignmentDTO | null>(null);
  const [responseText, setResponseText] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/assignments");
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const filtered = useMemo(() => {
    if (filter === "all") return assignments;
    return assignments.filter((a) => a.submissionStatus === filter);
  }, [assignments, filter]);

  const openModal = (a: StudentAssignmentDTO) => {
    setSelected(a);
    setResponseText(a.submissionContent || "");
    setFileUrl("");
    setSubmitMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      const res = await fetch("/api/student/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: selected.id,
          content: responseText,
          fileUrl: fileUrl || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitMsg(data.error || "Failed to submit.");
      } else {
        setSubmitMsg("Assignment submitted successfully!");
        loadAssignments();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: { key: "all" | StudentAssignmentStatus; label: string }[] = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "submitted", label: "Submitted" },
    { key: "reviewed", label: "Reviewed" },
    { key: "overdue", label: "Overdue" },
  ];

  return (
    <div className="space-y-6">
      <StudentPageHeader
        title="Assignments"
        description="View coursework across your active batches and submit your responses."
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              filter === t.key
                ? "bg-[#2458CC] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No assignments found"
          description="Assignments from your enrolled batches will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#2458CC] uppercase">
                    {a.courseTitle} • {a.batchName}
                  </span>
                  <StatusBadge status={a.submissionStatus} />
                </div>
                <h3 className="text-base font-bold text-[#09265D]">{a.title}</h3>
                <p className="text-xs text-slate-600 line-clamp-2">{a.description}</p>
                <p className="text-[11px] text-slate-400">
                  Instructor: {a.teacherName} • Assigned:{" "}
                  {new Date(a.assignedAt).toLocaleDateString()} • Due:{" "}
                  {new Date(a.dueAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-xs font-semibold text-slate-500">
                  Max Score: {a.maxScore}
                  {a.score !== null && a.score !== undefined ? ` • Scored: ${a.score}` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => openModal(a)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold cursor-pointer"
                >
                  View Assignment
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl text-xs">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold text-[#2458CC] uppercase">
                  {selected.courseTitle}
                </p>
                <h3 className="text-base font-bold text-[#09265D] mt-0.5">{selected.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-slate-600 leading-relaxed whitespace-pre-line">
              {selected.description}
            </p>

            {selected.feedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                <strong>Instructor Feedback:</strong> {selected.feedback}
              </div>
            )}

            {submitMsg && (
              <div className="p-3 rounded-xl bg-[#F2F6FF] text-[#2458CC] font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Your Submission *</label>
                <textarea
                  rows={4}
                  required
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Write your answer or summary here..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Attachment Link (Optional)
                </label>
                <input
                  type="url"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  {selected.submissionStatus === "submitted" ? "Update Submission" : "Submit Work"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
