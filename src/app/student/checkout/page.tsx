"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, AlertCircle, CheckCircle2, Loader2, CreditCard, Building2 } from "lucide-react";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { CheckoutSummary } from "@/features/payments/components/CheckoutSummary";
import type { CheckoutOrderDTO } from "@/features/payments/types/payment.types";
import type { PaymentGateway } from "@/models/payment";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId") || "";
  const batchId = searchParams.get("batchId") || "";

  const [gateway, setGateway] = useState<PaymentGateway>("razorpay");
  const [order, setOrder] = useState<CheckoutOrderDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    async function initOrder() {
      if (!courseId || !batchId) {
        setErrorMsg("Missing course or batch selection.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/payments/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId, batchId, gateway }),
        });

        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || "Unable to initialize checkout.");
          setOrder(null);
        } else {
          setOrder(data.order);
        }
      } catch {
        setErrorMsg("Network error initializing checkout.");
      } finally {
        setLoading(false);
      }
    }

    initOrder();
  }, [courseId, batchId, gateway]);

  const handlePayWithRazorpay = async () => {
    if (!order || !order.razorpayConfigured || !order.gatewayOrderId || !order.razorpayKeyId) {
      return;
    }

    setProcessing(true);
    setErrorMsg(null);

    if (!window.Razorpay) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
        document.body.appendChild(script);
      }).catch((err) => {
        setErrorMsg(err.message);
        setProcessing(false);
      });
    }

    if (!window.Razorpay) return;

    const rzp = new window.Razorpay({
      key: order.razorpayKeyId,
      amount: Math.round(order.amount * 100),
      currency: order.currency,
      name: "EducaBridge Academy",
      description: `${order.courseTitle} — ${order.batchName}`,
      order_id: order.gatewayOrderId,
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        const verifyRes = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(response),
        });
        const verifyData = await verifyRes.json();
        if (verifyRes.ok && verifyData.success) {
          router.push(`/student/my-courses/${verifyData.enrollmentId}`);
        } else {
          setErrorMsg(verifyData.error || "Payment verification failed.");
          setProcessing(false);
        }
      },
      modal: {
        ondismiss: () => setProcessing(false),
      },
    });

    rzp.open();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        href="/student/courses"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#09265D]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Explore Courses
      </Link>

      <StudentPageHeader
        title="Secure Checkout"
        description="Complete your payment to activate your batch seat."
      />

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : order ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-2xs">
            <h2 className="text-base font-bold text-[#09265D]">Payment Method</h2>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setGateway("razorpay")}
                className={`w-full flex items-center gap-3 p-4 rounded-xl border text-left cursor-pointer ${
                  gateway === "razorpay"
                    ? "border-[#2458CC] bg-[#F2F6FF]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <CreditCard className="w-5 h-5 text-[#2458CC]" />
                <div>
                  <p className="text-sm font-bold text-[#09265D]">Razorpay Online Checkout</p>
                  <p className="text-xs text-slate-500">UPI, Cards, NetBanking</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGateway("manual_upi");
                  setInfoMsg(
                    "Offline UPI / Bank Transfer request recorded. Your enrolment will activate once an administrator verifies your payment."
                  );
                }}
                className={`w-full flex items-center gap-3 p-4 rounded-xl border text-left cursor-pointer ${
                  gateway !== "razorpay"
                    ? "border-[#2458CC] bg-[#F2F6FF]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Building2 className="w-5 h-5 text-[#2458CC]" />
                <div>
                  <p className="text-sm font-bold text-[#09265D]">Manual UPI / Bank Transfer</p>
                  <p className="text-xs text-slate-500">Requires admin verification</p>
                </div>
              </button>
            </div>

            {order.configurationMessage && gateway === "razorpay" && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed">
                {order.configurationMessage}
              </div>
            )}

            {gateway === "razorpay" && (
              <button
                type="button"
                disabled={!order.razorpayConfigured || processing}
                onClick={handlePayWithRazorpay}
                className="w-full py-3 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
              >
                {processing ? "Processing…" : `Pay ₹${order.amount.toLocaleString("en-IN")}`}
              </button>
            )}
          </div>

          <CheckoutSummary order={order} />
        </div>
      ) : null}
    </div>
  );
}

export default function StudentCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#2458CC] mx-auto" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
