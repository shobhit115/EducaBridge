"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  LogIn,
  ShoppingBag,
  Calendar,
} from "lucide-react";
import { BatchSelector } from "@/features/batches/components/BatchSelector";
import type { BatchDTO } from "@/features/batches/types/batch.types";
import type { CourseDTO } from "@/features/courses/types/course.types";

interface PublicCourseBuyPanelProps {
  course: CourseDTO;
  batches: BatchDTO[];
  isLoggedIn: boolean;
  userRole?: string | null;
}

export default function PublicCourseBuyPanel({
  course,
  batches,
  isLoggedIn,
  userRole,
}: PublicCourseBuyPanelProps) {
  const router = useRouter();
  const eligibleBatches = batches.filter(
    (b) => b.status === "open" && b.availableSeats > 0
  );
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(
    eligibleBatches[0]?.id ?? null
  );

  const isAvailable =
    course.status === "published" && eligibleBatches.length > 0;
  const selectedBatch = batches.find((b) => b.id === selectedBatchId) ?? null;
  const totalFee =
    (selectedBatch?.price ?? course.basePrice) + (course.registrationFee ?? 0);

  const handleBuy = () => {
    if (!isAvailable || !selectedBatchId) return;
    if (!isLoggedIn) {
      router.push("/signin");
      return;
    }
    if (userRole === "student") {
      router.push(
        `/student/checkout?courseId=${encodeURIComponent(
          course.id
        )}&batchId=${encodeURIComponent(selectedBatchId)}`
      );
      return;
    }
    router.push("/signin");
  };

  return (
    <aside className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-5 lg:sticky lg:top-24">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase">
            Course Fee
          </p>
          <p className="text-3xl font-black text-[#09265D]">
            ₹{totalFee.toLocaleString("en-IN")}
          </p>
          {course.registrationFee ? (
            <p className="text-[11px] text-slate-500 mt-0.5">
              Includes ₹{course.registrationFee.toLocaleString("en-IN")}{" "}
              registration fee
            </p>
          ) : null}
        </div>

        {isAvailable ? (
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold">
            Available
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px] font-bold">
            <CalendarClock className="w-3 h-3" />
            Coming Soon
          </span>
        )}
      </div>

      {isAvailable ? (
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold text-[#09265D]">
            Select an Available Batch
          </h2>
          <BatchSelector
            batches={batches}
            selectedBatchId={selectedBatchId}
            onSelect={setSelectedBatchId}
          />
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 leading-relaxed">
          {course.status === "draft"
            ? "This course is coming soon. Batch schedules and enrollment will open shortly."
            : "No open batches currently have seats available. New cohorts are announced soon."}
        </div>
      )}

      {isAvailable && (
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={!selectedBatchId}
            onClick={handleBuy}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isLoggedIn && userRole === "student" ? (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>Buy Course &amp; Enroll</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Sign In to Buy Course</span>
              </>
            )}
          </button>

          {!isLoggedIn && (
            <p className="text-[11px] text-slate-500 text-center">
              Please sign in or create a student account to complete enrollment.
            </p>
          )}
        </div>
      )}

      <div className="pt-3 border-t border-slate-100">
        <Link
          href="/contact?tab=demo"
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#09265D] transition-colors"
        >
          <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
          <span>Book a Free Demo</span>
        </Link>
      </div>
    </aside>
  );
}
