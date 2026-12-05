import React from "react";
import { Calendar, Clock, Users, UserCheck, Edit3 } from "lucide-react";
import type { BatchDTO } from "../types/batch.types";

interface BatchCardProps {
  batch: BatchDTO;
  onEdit?: (batch: BatchDTO) => void;
  onToggleStatus?: (batch: BatchDTO, nextStatus: BatchDTO["status"]) => void;
}

const STATUS_BADGE: Record<BatchDTO["status"], string> = {
  open: "bg-emerald-50 text-emerald-700 border-emerald-200",
  upcoming: "bg-blue-50 text-[#2458CC] border-blue-200",
  full: "bg-amber-50 text-amber-700 border-amber-200",
  ongoing: "bg-purple-50 text-purple-700 border-purple-200",
  completed: "bg-slate-100 text-slate-600 border-slate-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export function BatchCard({ batch, onEdit, onToggleStatus }: BatchCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-[#F2F6FF] text-[#2458CC]">
              {batch.batchCode}
            </span>
            <span className="text-[11px] font-bold uppercase text-slate-400">
              {batch.batchType}
            </span>
          </div>
          <h4 className="text-base font-extrabold text-[#09265D] mt-1">{batch.batchName}</h4>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase ${STATUS_BADGE[batch.status]}`}
        >
          {batch.status}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
          <span>{batch.schedule}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
          <span>
            {batch.classTimings} ({batch.timezone})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 text-[#2458CC]" />
          <span>{batch.teacher ? batch.teacher.fullName : "Instructor TBA"}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-[#2458CC]" />
          <span>
            {batch.enrolledCount}/{batch.capacity} enrolled •{" "}
            <strong className="text-[#09265D]">{batch.availableSeats} seats left</strong>
          </span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-[#09265D]">
          Fee: ₹{(batch.price ?? 0).toLocaleString("en-IN")}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onToggleStatus && batch.status !== "open" && batch.availableSeats > 0 && (
            <button
              type="button"
              onClick={() => onToggleStatus(batch, "open")}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
            >
              Open Enrolment
            </button>
          )}
          {onToggleStatus && batch.status === "open" && (
            <button
              type="button"
              onClick={() => onToggleStatus(batch, "upcoming")}
              className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold cursor-pointer"
            >
              Close Enrolment
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(batch)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
