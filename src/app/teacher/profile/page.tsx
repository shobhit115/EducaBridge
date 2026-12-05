"use client";

import React, { useState, useEffect } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import type { TeacherBatchDTO } from "@/features/teacher/types/teacher.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

export default function TeacherProfilePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [batches, setBatches] = useState<TeacherBatchDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/teacher/profile");
        if (res.ok) {
          const data = await res.json();
          setFullName(data.profile.fullName || "");
          setEmail(data.profile.email || "");
          setPhone(data.profile.phone || "");
          setPreferredLanguage(data.profile.preferredLanguage || "");
          setIsActive(Boolean(data.profile.isActive));
          setBatches(data.batches || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/teacher/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">My Profile</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          View your instructor profile and assigned cohorts.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#09265D] text-white flex items-center justify-center text-xl font-bold uppercase">
            {fullName.charAt(0) || "T"}
          </div>
          <div>
            <h2 className="text-base font-bold text-[#09265D]">{fullName}</h2>
            <p className="text-xs text-slate-500">
              {email} • {preferredLanguage}
            </p>
          </div>
        </div>
        <StatusBadge status={isActive ? "active" : "inactive"} />
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4 text-xs"
      >
        {saved && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Profile updated.
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold cursor-pointer"
        >
          {saving ? "Saving…" : "Save Profile"}
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
        <h2 className="text-sm font-bold text-[#09265D]">
          Assigned Batches ({batches.length})
        </h2>
        {batches.length === 0 ? (
          <p className="text-xs text-slate-400">No batches assigned yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {batches.map((b) => (
              <div key={b.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#09265D]">{b.batchName}</p>
                  <p className="text-slate-500">
                    {b.courseTitle} • {b.schedule}
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
