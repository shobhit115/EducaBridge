"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { GraduationCap, UserCheck, Layers, AlertCircle, Plus, Search, Eye, X, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { TableSkeleton } from "@/components/admin/shared/LoadingSkeleton";
import { EmptyState } from "@/components/admin/shared/EmptyState";
import type { BatchDTO } from "@/features/batches/types/batch.types";

interface TeacherRow {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  preferred_language?: string;
}

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [batches, setBatches] = useState<BatchDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [newTeacher, setNewTeacher] = useState({
    fullName: "",
    email: "",
    phone: "",
    language: "French",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherRow | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, bRes] = await Promise.all([
        fetch("/api/admin/list-teachers"),
        fetch("/api/admin/batches"),
      ]);
      if (tRes.ok) {
        const tData = await tRes.json();
        setTeachers(tData.teachers || []);
      }
      if (bRes.ok) {
        const bData = await bRes.json();
        setBatches(bData.batches || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTeachers = useMemo(() => {
    if (!search.trim()) return teachers;
    const q = search.toLowerCase();
    return teachers.filter(
      (t) =>
        t.full_name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        (t.preferred_language || "").toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const assignedBatchesCount = batches.filter((b) => Boolean(b.teacherId)).length;
  const unassignedBatchesCount = batches.filter((b) => !b.teacherId).length;

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/create-teacher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTeacher),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Failed to add teacher.");
      } else {
        setShowAddModal(false);
        setNewTeacher({ fullName: "", email: "", phone: "", language: "French" });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers Management"
        description="Manage instructors, their assigned batches, and teaching schedules."
        actions={
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Teacher
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Teachers" value={teachers.length} icon={GraduationCap} loading={loading} />
        <StatCard label="Active Teachers" value={teachers.length} icon={UserCheck} loading={loading} />
        <StatCard label="Assigned Batches" value={assignedBatchesCount} icon={Layers} loading={loading} />
        <StatCard label="Unassigned Batches" value={unassignedBatchesCount} icon={AlertCircle} loading={loading} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teachers by name, email, or language…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm"
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : filteredTeachers.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No teachers found"
          description="Add your first instructor to assign them to upcoming batches."
          action={
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Teacher
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Instructor</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Assigned Batches</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTeachers.map((t) => {
                  const tBatches = batches.filter((b) => b.teacherId === t.id);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#F2F6FF] text-[#2458CC] font-bold flex items-center justify-center shrink-0">
                            {t.full_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-[#09265D]">{t.full_name}</p>
                            <p className="text-[11px] text-slate-400">{t.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">
                        {t.preferred_language || "—"}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-semibold">
                        {tBatches.length} batch{tBatches.length === 1 ? "" : "es"}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status="active" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTeacher(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF] font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Teacher Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTeacher}
            className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#09265D]">Add New Instructor</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {feedback && (
              <p className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{feedback}</p>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={newTeacher.fullName}
                onChange={(e) => setNewTeacher({ ...newTeacher, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
              <input
                type="email"
                required
                value={newTeacher.email}
                onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                <input
                  type="text"
                  value={newTeacher.phone}
                  onChange={(e) => setNewTeacher({ ...newTeacher, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Language</label>
                <select
                  value={newTeacher.language}
                  onChange={(e) => setNewTeacher({ ...newTeacher, language: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  <option value="French">French</option>
                  <option value="German">German</option>
                  <option value="Spanish">Spanish</option>
                  <option value="English">English</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2458CC] text-white text-xs font-semibold cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Create & Email Credentials
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Teacher Profile Modal */}
      {selectedTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-5 space-y-4 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#09265D]">Instructor Profile</h3>
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F5F6F8] space-y-1">
              <p className="text-sm font-bold text-[#09265D]">{selectedTeacher.full_name}</p>
              <p className="text-slate-600">{selectedTeacher.email}</p>
              <p className="text-slate-500">
                Specialty: {selectedTeacher.preferred_language || "Language Instruction"}
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-[#09265D]">Assigned Batches & Schedules</h4>
              {batches.filter((b) => b.teacherId === selectedTeacher.id).length === 0 ? (
                <p className="text-slate-400">No batches currently assigned.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {batches
                    .filter((b) => b.teacherId === selectedTeacher.id)
                    .map((b) => (
                      <div key={b.id} className="p-3 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-[#09265D]">{b.batchName}</p>
                          <p className="text-slate-500">
                            {b.schedule} • {b.classTimings}
                          </p>
                        </div>
                        <StatusBadge status={b.status} />
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
