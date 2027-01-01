import React from "react";
import Link from "next/link";
import { Calendar, Clock, Users, UserCheck, Edit3, ArrowRight } from "lucide-react";
import type { BatchDTO } from "../types/batch.types";

interface BatchCardProps {
  batch: BatchDTO;
  /** Only published courses allow opening enrolment on their batches */
  canOpenEnrolment?: boolean;
  onEdit?: (batch: BatchDTO) => void;
  onToggleStatus?: (batch: BatchDTO, nextStatus: BatchDTO["status"]) => void;
}

const STATUS_BADGE: Record<BatchDTO["status"], string> = {
  open: "bg-emerald-50 text-emerald-700 border-emerald-200",
  upcoming: "bg-[#F2F6FF] text-[#2458CC] border-blue-200",
  full: "bg-amber-50 text-amber-700 border-amber-200",
  ongoing: "bg-purple-50 text-purple-700 border-purple-200",
  completed: "bg-slate-100 text-slate-600 border-slate-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export function BatchCard({
  batch,
  canOpenEnrolment = true,
  onEdit,
  onToggleStatus,
}: BatchCardProps) {
  const fillPercent =
    batch.capacity > 0
      ? Math.min(100, Math.round((batch.enrolledCount / batch.capacity) * 100))
      : 0;

  return (
    <article className="bg-white rounded-2xl border border-slate-200/85 hover:border-[#2458CC]/35 p-5 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <h4 className="text-base font-extrabold text-[#09265D] leading-snug">
              <Link
                href={`/admin/batches/${batch.id}`}
                className="hover:text-[#2458CC] transition-colors"
              >
                {batch.batchName}
              </Link>
            </h4>
            <span
              className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${STATUS_BADGE[batch.status]}`}
            >
              {batch.status}
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F2F6FF] text-[#2458CC] border border-[#2458CC]/20 shrink-0">
            {batch.batchCode}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
            <span className="truncate">{batch.schedule}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
            <span className="truncate">{batch.classTimings}</span>
          </div>
          <div className="flex items-center gap-1.5 sm:col-span-2">
            <UserCheck className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
            <span>{batch.teacher ? batch.teacher.fullName : "Instructor TBA"}</span>
          </div>
        </div>

        {/* Seat Capacity Bar */}
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
              <Users className="w-3.5 h-3.5 text-[#2458CC]" />
              {batch.enrolledCount}/{batch.capacity} enrolled
            </span>
            <span
              className={`font-bold ${
                batch.availableSeats > 0 ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {batch.availableSeats} seats left
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-[#2458CC] rounded-full transition-[width] duration-300"
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>
      </div>

      <footer className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-1.5">
        {onToggleStatus && batch.status !== "open" && batch.availableSeats > 0 && (
          <button
            type="button"
            disabled={!canOpenEnrolment}
            title={
              canOpenEnrolment
                ? "Open batch for student enrolment"
                : "Publish the course first to open enrolment"
            }
            onClick={() => canOpenEnrolment && onToggleStatus(batch, "open")}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Open Enrolment
          </button>
        )}
        {onToggleStatus && batch.status === "open" && (
          <button
            type="button"
            onClick={() => onToggleStatus(batch, "upcoming")}
            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold transition-colors cursor-pointer"
          >
            Close Enrolment
          </button>
        )}
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(batch)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </button>
        )}
        <Link
          href={`/admin/batches/${batch.id}`}
          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#09265D] hover:bg-[#2458CC] text-white text-xs font-bold transition-colors"
        >
          Open
          <ArrowRight className="w-3 h-3" />
        </Link>
      </footer>
    </article>
  );
}
