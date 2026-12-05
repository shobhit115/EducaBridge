"use client";

import React, { useState, useEffect } from "react";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";

export default function StudentProfilePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("French");
  const [createdAt, setCreatedAt] = useState("");
  const [summary, setSummary] = useState({ activeCount: 0, completedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/student/profile");
        if (res.ok) {
          const data = await res.json();
          setFullName(data.profile.fullName || "");
          setEmail(data.profile.email || "");
          setPhone(data.profile.phone || "");
          setPreferredLanguage(data.profile.preferredLanguage || "French");
          setCreatedAt(data.profile.createdAt || "");
          setSummary(data.enrollmentSummary || { activeCount: 0, completedCount: 0 });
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
    setMsg(null);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, preferredLanguage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Update failed." });
      } else {
        setMsg({ type: "ok", text: "Profile updated successfully." });
      }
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
      <StudentPageHeader
        title="My Profile"
        description="Manage your personal contact information and learning preferences."
      />

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#2458CC] text-white flex items-center justify-center text-xl font-bold uppercase">
            {fullName.charAt(0) || "S"}
          </div>
          <div>
            <h2 className="text-base font-bold text-[#09265D]">{fullName}</h2>
            <p className="text-xs text-slate-500">{email}</p>
            {createdAt && (
              <p className="text-[11px] text-slate-400 mt-0.5">
                Member since {new Date(createdAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="px-3.5 py-2 rounded-xl bg-[#F5F6F8] text-center">
            <p className="font-bold text-[#09265D] text-base">{summary.activeCount}</p>
            <p className="text-slate-500">Active Courses</p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#F5F6F8] text-center">
            <p className="font-bold text-[#09265D] text-base">{summary.completedCount}</p>
            <p className="text-slate-500">Completed</p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4 text-xs sm:text-sm"
      >
        {msg && (
          <div
            className={`p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
              msg.type === "ok"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {msg.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{msg.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Email Address (Read-only)
            </label>
            <input
              type="email"
              disabled
              value={email}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 ..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Preferred Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
            >
              <option value="English">English</option>
              <option value="French">French</option>
              <option value="German">German</option>
              <option value="Spanish">Spanish</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold cursor-pointer"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}
