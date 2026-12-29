"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, CreditCard } from "lucide-react";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { CheckoutSummary } from "@/features/payments/components/CheckoutSummary";
import type { CheckoutOrderDTO } from "@/features/payments/types/payment.types";
import { toast } from "@/lib/toast";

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

  const [order, setOrder] = useState<CheckoutOrderDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    async function initOrder() {
      if (!courseId || !batchId) {
        toast.error("Missing course or batch selection.");
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res = await fetch("/api/payments/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId, batchId, gateway: "razorpay" }),
        });

        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "Unable to initialize checkout.");
          setOrder(null);
        } else {
          setOrder(data.order);
        }
      } catch {
        toast.error("Network error initializing checkout.");
      } finally {
        setLoading(false);
      }
    }

    initOrder();
  }, [courseId, batchId]);

  const handlePayWithRazorpay = async () => {
    if (!order || !order.razorpayConfigured || !order.gatewayOrderId || !order.razorpayKeyId) {
      return;
    }

    setProcessing(true);

    if (!window.Razorpay) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
        document.body.appendChild(script);
      }).catch((err) => {
        toast.error(err.message);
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
          toast.success("Payment verified. Redirecting to your course…");
          router.push(`/student/my-courses/${verifyData.enrollmentId}`);
        } else {
          toast.error(verifyData.error || "Payment verification failed.");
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

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : order ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-2xs">
            <h2 className="text-base font-bold text-[#09265D]">Payment Method</h2>

            <div className="space-y-2.5">
              <div className="w-full flex items-center gap-3 p-4 rounded-xl border border-[#2458CC] bg-[#F2F6FF] text-left">
                <CreditCard className="w-5 h-5 text-[#2458CC]" />
                <div>
                  <p className="text-sm font-bold text-[#09265D]">Razorpay Online Checkout</p>
                  <p className="text-xs text-slate-500">UPI, Cards, NetBanking</p>
                </div>
              </div>
            </div>

            {order.configurationMessage && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed">
                {order.configurationMessage}
              </div>
            )}

            <button
              type="button"
              disabled={!order.razorpayConfigured || processing}
              onClick={handlePayWithRazorpay}
              className="w-full py-3 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
            >
              {processing ? "Processing…" : `Pay ₹${order.amount.toLocaleString("en-IN")}`}
            </button>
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
