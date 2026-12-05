"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Megaphone, Plus, X, Loader2 } from "lucide-react";

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  batchId?: string | null;
  isPinned: boolean;
  publishedAt: string;
}

export default function TeacherAnnouncementsPage() {
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ batchId: "", title: "", body: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/announcements");
      if (res.ok) {
        const data = await res.json();
        setBatches(data.batches || []);
        setItems(data.announcements || []);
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
      const res = await fetch("/api/teacher/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowCreate(false);
        setForm({ ...form, title: "", body: "" });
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
          <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">Announcements</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            View academy updates and post announcements to your assigned batches.
          </p>
        </div>
        <button
          type="button"
          disabled={batches.length === 0}
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Post Batch Announcement
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <Megaphone className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#09265D]">No announcements yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2">
                {a.isPinned && (
                  <span className="px-2 py-0.5 rounded bg-[#F2F6FF] text-[#2458CC] text-[10px] font-bold uppercase">
                    Pinned
                  </span>
                )}
                <span className="text-[11px] text-slate-400">
                  {new Date(a.publishedAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="text-sm font-bold text-[#09265D]">{a.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{a.body}</p>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#09265D]">Post Batch Announcement</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Assigned Batch *</label>
              <select
                value={form.batchId}
                onChange={(e) => setForm({ ...form, batchId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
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
              <label className="block font-semibold text-slate-600 mb-1">Message *</label>
              <textarea
                rows={4}
                required
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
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
                {saving ? "Posting…" : "Post Announcement"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
