import React from "react";
import Link from "next/link";
import { Calendar, Clock, Video, ExternalLink, UserCheck, ArrowRight } from "lucide-react";
import type { StudentClassSessionDTO } from "../../types/student.types";
import { SectionHeader } from "@/components/student/shared/SectionHeader";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

export function UpcomingClasses({ classes }: { classes: StudentClassSessionDTO[] }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
      <SectionHeader
        title="Upcoming Classes"
        subtitle="Chronological schedule across all your active courses"
        action={
          <Link
            href="/student/schedule"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2458CC] hover:text-[#09265D]"
          >
            <span>Full Schedule</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {classes.length === 0 ? (
        <div className="py-8 text-center space-y-1.5">
          <Calendar className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">No upcoming classes scheduled</p>
          <p className="text-[11px] text-slate-400">
            Scheduled live sessions from your enrolled batches will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.slice(0, 6).map((cls) => {
            const start = new Date(cls.scheduledAt);
            const end = new Date(start.getTime() + cls.durationMinutes * 60 * 1000);
            const canJoin = Boolean(cls.meetingUrl) && (cls.status === "scheduled" || cls.status === "live");

            return (
              <div
                key={cls.id}
                className="p-4 rounded-xl border border-slate-200/80 bg-[#F5F6F8]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#F2F6FF] text-[#2458CC] text-[10px] font-bold">
                      {cls.courseTitle}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {cls.batchName}
                    </span>
                    <StatusBadge status={cls.status} />
                  </div>
                  <p className="text-sm font-bold text-[#09265D] truncate">{cls.title}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                      {start.toLocaleDateString("en-IN", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                      {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} –{" "}
                      {end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} ({cls.timezone})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-[#2458CC]" />
                      {cls.teacherName}
                    </span>
                  </div>
                </div>

                {canJoin ? (
                  <a
                    href={cls.meetingUrl!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold shrink-0 transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Join Class</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400 shrink-0">
                    Link available before class
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
