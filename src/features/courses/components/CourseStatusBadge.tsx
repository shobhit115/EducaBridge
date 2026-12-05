import React from "react";
import type { CourseStatus } from "../types/course.types";

const STATUS_STYLES: Record<CourseStatus, string> = {
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  draft: "bg-amber-50 text-amber-700 border-amber-200",
  archived: "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_LABELS: Record<CourseStatus, string> = {
  published: "Published",
  draft: "Draft",
  archived: "Archived",
};

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
