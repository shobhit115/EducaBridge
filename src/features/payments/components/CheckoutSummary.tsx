import React from "react";
import { ShieldCheck, Lock } from "lucide-react";
import type { CheckoutOrderDTO } from "../types/payment.types";

export function CheckoutSummary({ order }: { order: CheckoutOrderDTO }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-extrabold text-[#09265D]">Order Summary</h2>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
          <Lock className="w-3 h-3" /> Server-Verified Pricing
        </span>
      </div>

      <div className="space-y-2 text-sm border-y border-slate-100 py-4">
        <div className="flex justify-between">
          <span className="text-slate-500">Course</span>
          <span className="font-bold text-[#09265D] text-right">{order.courseTitle}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Selected Batch</span>
          <span className="font-semibold text-slate-700">{order.batchName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Payment Method</span>
          <span className="font-semibold text-slate-700 uppercase text-xs">
            {order.gateway}
            {order.environment === "sandbox" ? " (Sandbox)" : ""}
          </span>
        </div>
        {order.gatewayOrderId && (
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Order Ref</span>
            <span className="font-mono text-[11px] text-slate-600 truncate">
              {order.gatewayOrderId}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-slate-600">Total Payable</span>
        <span className="text-2xl font-black text-[#09265D]">
          ₹{order.amount.toLocaleString("en-IN")}
        </span>
      </div>

      <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-[#F5F8FF] p-3 rounded-xl">
        <ShieldCheck className="w-4 h-4 text-[#2458CC] shrink-0 mt-0.5" />
        <span>
          Your enrolment will be activated automatically once payment verification completes.
        </span>
      </div>
    </div>
  );
}
