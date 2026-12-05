"use client";

import React, { useState, useEffect } from "react";
import { Megaphone, Loader2 } from "lucide-react";
import type { StudentAnnouncementDTO } from "@/features/student/types/student.types";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { EmptyState } from "@/components/student/shared/EmptyState";

export default function StudentAnnouncementsPage() {
  const [items, setItems] = useState<StudentAnnouncementDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/student/announcements");
        if (res.ok) {
          const data = await res.json();
          setItems(data.announcements || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <StudentPageHeader
        title="Announcements"
        description="Academy-wide updates and notices for your enrolled batches."
      />

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Important updates from your instructors and the academy will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <div
              key={a.id}
              className={`bg-white rounded-2xl border p-5 shadow-2xs space-y-2 ${
                a.isPinned ? "border-[#2458CC]/40 bg-[#F2F6FF]/30" : "border-slate-200/80"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {a.isPinned && (
                    <span className="px-2 py-0.5 rounded bg-[#2458CC] text-white text-[10px] font-bold uppercase">
                      Important
                    </span>
                  )}
                  <span className="text-[11px] font-semibold text-slate-400">
                    {new Date(a.publishedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <h2 className="text-base font-bold text-[#09265D]">{a.title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {a.body}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
