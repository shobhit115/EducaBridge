import React from "react";
import Link from "next/link";
import { Megaphone, ArrowRight } from "lucide-react";
import type { StudentAnnouncementDTO } from "../../types/student.types";

export function StudentAnnouncements({
  announcements,
}: {
  announcements: StudentAnnouncementDTO[];
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#09265D]">Announcements</h3>
        <Link
          href="/student/announcements"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2458CC] hover:text-[#09265D]"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {announcements.length === 0 ? (
        <div className="py-6 text-center space-y-1">
          <Megaphone className="w-6 h-6 text-slate-300 mx-auto" />
          <p className="text-xs text-slate-500">No announcements yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.slice(0, 4).map((a) => (
            <div
              key={a.id}
              className="pb-3 border-b border-slate-100 last:border-none last:pb-0 space-y-1"
            >
              <div className="flex items-center gap-2">
                {a.isPinned && (
                  <span className="px-1.5 py-0.5 rounded bg-[#F2F6FF] text-[#2458CC] text-[10px] font-bold">
                    Pinned
                  </span>
                )}
                <p className="text-xs font-bold text-[#09265D] truncate">{a.title}</p>
              </div>
              <p className="text-[11px] text-slate-600 line-clamp-2">{a.body}</p>
              <p className="text-[10px] text-slate-400">
                {new Date(a.publishedAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
