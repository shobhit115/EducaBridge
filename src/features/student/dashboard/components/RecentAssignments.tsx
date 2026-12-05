import React from "react";
import Link from "next/link";
import { FileText, ArrowRight } from "lucide-react";
import type { StudentAssignmentDTO } from "../../types/student.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

export function RecentAssignments({
  assignments,
}: {
  assignments: StudentAssignmentDTO[];
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#09265D]">Pending Assignments</h3>
        <Link
          href="/student/assignments"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2458CC] hover:text-[#09265D]"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {assignments.length === 0 ? (
        <div className="py-6 text-center space-y-1">
          <FileText className="w-6 h-6 text-slate-300 mx-auto" />
          <p className="text-xs text-slate-500">No pending assignments right now.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {assignments.slice(0, 4).map((a) => (
            <Link
              key={a.id}
              href="/student/assignments"
              className="block p-3 rounded-xl border border-slate-200/80 hover:border-[#2458CC]/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#09265D] truncate">{a.title}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {a.courseTitle} • Due {new Date(a.dueAt).toLocaleDateString()}
                  </p>
                </div>
                <StatusBadge status={a.submissionStatus} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
