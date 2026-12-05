"use client";

import React, { useState, useEffect, useCallback } from "react";
import { FolderOpen, Plus, ExternalLink, Trash2, X, Loader2 } from "lucide-react";

interface MaterialRow {
  id: string;
  batchId: string;
  batchName: string;
  courseTitle: string;
  title: string;
  description: string;
  materialType: string;
  resourceUrl: string;
  createdAt: string;
}

export default function TeacherMaterialsPage() {
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    batchId: "",
    title: "",
    description: "",
    materialType: "pdf",
    resourceUrl: "",
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/materials");
      if (res.ok) {
        const data = await res.json();
        setBatches(data.batches || []);
        setMaterials(data.materials || []);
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
      const res = await fetch("/api/teacher/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowAdd(false);
        setForm({ ...form, title: "", description: "", resourceUrl: "" });
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/teacher/materials?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">Learning Materials</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Share worksheets, PDFs, and study resources with your assigned batches.
          </p>
        </div>
        <button
          type="button"
          disabled={batches.length === 0}
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Material
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : materials.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#09265D]">No learning materials shared yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {materials.map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between space-y-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#2458CC] uppercase">
                    {m.courseTitle} • {m.batchName}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                    {m.materialType}
                  </span>
                </div>
                <h2 className="text-sm font-bold text-[#09265D]">{m.title}</h2>
                {m.description && <p className="text-slate-600">{m.description}</p>}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <a
                  href={m.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#2458CC] hover:underline"
                >
                  Open Resource <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(m.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#09265D]">Add Learning Material</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="p-1 cursor-pointer">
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
              <label className="block font-semibold text-slate-600 mb-1">Type</label>
              <select
                value={form.materialType}
                onChange={(e) => setForm({ ...form, materialType: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
              >
                <option value="pdf">PDF</option>
                <option value="document">Document</option>
                <option value="worksheet">Worksheet</option>
                <option value="notes">Study Notes</option>
                <option value="link">External Link</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Resource URL *</label>
              <input
                type="url"
                required
                value={form.resourceUrl}
                onChange={(e) => setForm({ ...form, resourceUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#2458CC] text-white font-semibold cursor-pointer"
              >
                {saving ? "Saving…" : "Add Material"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
