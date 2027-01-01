"use client";

import React from "react";
import { Calendar, Clock, Users, CheckCircle2 } from "lucide-react";
import type { BatchDTO } from "../types/batch.types";

interface BatchSelectorProps {
  batches: BatchDTO[];
  selectedBatchId: string | null;
  onSelect: (batchId: string) => void;
}

export function BatchSelector({
  batches,
  selectedBatchId,
  onSelect,
}: BatchSelectorProps) {
  const openBatches = batches.filter(
    (b) => b.status === "open" && b.availableSeats > 0
  );

  if (openBatches.length === 0) {
    return (
      <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-medium">
        No open batches are currently available for this course. Please check back soon.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {openBatches.map((batch) => {
        const isEligible = batch.status === "open" && batch.availableSeats > 0;
        const isSelected = selectedBatchId === batch.id;

        return (
          <button
            key={batch.id}
            type="button"
            disabled={!isEligible}
            onClick={() => isEligible && onSelect(batch.id)}
            className={`w-full text-left p-4 rounded-2xl border transition-all ${
              isSelected
                ? "border-[#2458CC] bg-[#F2F6FF] ring-2 ring-[#2458CC]/20"
                : isEligible
                ? "border-slate-200 bg-white hover:border-[#2458CC]/50 cursor-pointer"
                : "border-slate-200 bg-slate-50 opacity-70 cursor-not-allowed"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-sm text-[#09265D]">{batch.batchName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F2F6FF] text-[#2458CC] font-mono text-[10px] font-bold">
                    {batch.batchCode}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                    {batch.schedule}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                    {batch.classTimings}
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-sm font-black text-[#09265D]">
                  ₹{(batch.price ?? 0).toLocaleString("en-IN")}
                </p>
                <p
                  className={`text-[11px] font-bold inline-flex items-center gap-1 mt-0.5 ${
                    isEligible ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  <Users className="w-3 h-3" />
                  {isEligible
                    ? `${batch.availableSeats} seats left`
                    : batch.status === "full" || batch.availableSeats === 0
                    ? "Batch Full"
                    : "Closed"}
                </p>
              </div>
            </div>

            {isSelected && (
              <div className="mt-2 pt-2 border-t border-[#2458CC]/20 flex items-center gap-1.5 text-xs font-bold text-[#2458CC]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Selected for enrolment</span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
