import React from "react";
import Link from "next/link";
import { BookOpen, ArrowRight } from "lucide-react";

interface CourseEmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function CourseEmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: CourseEmptyStateProps) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-10 sm:p-12 text-center space-y-4 shadow-xs">
      <div className="w-14 h-14 rounded-2xl bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center mx-auto">
        <BookOpen className="w-7 h-7" />
      </div>
      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="text-lg font-extrabold text-[#09265D]">{title}</h3>
        <p className="text-sm text-slate-500 leading-relaxed">{description}</p>
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold transition-colors shadow-sm"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      )}
      {actionLabel && !actionHref && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold transition-colors shadow-sm cursor-pointer"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
