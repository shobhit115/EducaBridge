"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { load } from "@cashfreepayments/cashfree-js";
import {
  ArrowLeft,
  Loader2,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
} from "lucide-react";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { CheckoutSummary } from "@/features/payments/components/CheckoutSummary";
import type {
  CheckoutOrderDTO,
  PaymentVerificationResult,
} from "@/features/payments/types/payment.types";
import { toast } from "@/lib/toast";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId") || "";
  const batchId = searchParams.get("batchId") || "";
  const returnedOrderId = searchParams.get("order_id") || "";

  const [order, setOrder] = useState<CheckoutOrderDTO | null>(null);
  const [verification, setVerification] =
    useState<PaymentVerificationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [processing, setProcessing] = useState(false);

  const verifyOrder = useCallback(
    async (orderIdToVerify: string, showToastOnPending = false) => {
      setVerifying(true);
      try {
        const res = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_id: orderIdToVerify }),
        });

        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "Unable to verify payment status.");
          setVerification(null);
          return null;
        }

        const result = data as PaymentVerificationResult;
        setVerification(result);

        if (result.status === "captured") {
          toast.success(
            result.alreadyProcessed
              ? "Payment already verified. Redirecting to your course…"
              : "Payment verified and enrolment activated!"
          );
          if (result.enrollmentId) {
            router.push(`/student/my-courses/${result.enrollmentId}`);
          }
        } else if (result.status === "pending" && showToastOnPending) {
          toast.info(
            result.message || "Payment is still pending confirmation."
          );
        } else if (result.status === "failed") {
          toast.error(result.message || "Payment failed. Please retry.");
        } else if (result.status === "cancelled") {
          toast.warning(
            result.message || "Payment was cancelled before completion."
          );
        }

        return result;
      } catch {
        toast.error("Network error verifying payment status.");
        return null;
      } finally {
        setVerifying(false);
      }
    },
    [router]
  );

  const createOrder = useCallback(async () => {
    if (!courseId || !batchId) {
      toast.error("Missing course or batch selection.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setVerification(null);
    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, batchId, gateway: "cashfree" }),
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
  }, [courseId, batchId]);

  useEffect(() => {
    let active = true;

    async function init() {
      // If redirected back from Cashfree Hosted Checkout, ALWAYS verify server-side first.
      if (returnedOrderId) {
        setLoading(true);
        await verifyOrder(returnedOrderId, false);
        if (active) setLoading(false);
        return;
      }

      if (active) {
        await createOrder();
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [returnedOrderId, verifyOrder, createOrder]);

  const handlePayWithCashfree = async () => {
    if (!order || !order.cashfreeConfigured || !order.paymentSessionId) {
      return;
    }

    setProcessing(true);
    try {
      const cashfree = await load({
        mode: order.environment === "production" ? "production" : "sandbox",
      });

      if (!cashfree) {
        throw new Error("Failed to load Cashfree Checkout SDK.");
      }

      const checkoutResult = await cashfree.checkout({
        paymentSessionId: order.paymentSessionId,
        redirectTarget: "_self",
      });

      if (checkoutResult?.error) {
        toast.error(
          checkoutResult.error.message || "Unable to launch Cashfree Checkout."
        );
        setProcessing(false);
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to open Cashfree Hosted Checkout."
      );
      setProcessing(false);
    }
  };

  const handleRetryCheckout = () => {
    const cleanUrl =
      courseId && batchId
        ? `/student/checkout?courseId=${encodeURIComponent(courseId)}&batchId=${encodeURIComponent(batchId)}`
        : "/student/courses";
    router.replace(cleanUrl);
    if (courseId && batchId) {
      void createOrder();
    }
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
        description="Complete your payment via Cashfree Hosted Checkout to activate your batch seat."
      />

      {loading || verifying ? (
        <div className="py-16 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#2458CC] mx-auto" />
          <p className="text-xs font-medium text-slate-500">
            {returnedOrderId
              ? "Verifying your payment status with Cashfree…"
              : "Preparing your checkout session…"}
          </p>
        </div>
      ) : verification ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-2xs max-w-xl space-y-5">
          {verification.status === "captured" && (
            <>
              <div className="flex items-center gap-3 text-emerald-700">
                <CheckCircle2 className="w-7 h-7 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-[#09265D]">
                    Payment Verified
                  </h2>
                  <p className="text-xs text-slate-500">
                    Order ID: <span className="font-mono">{verification.gatewayOrderId}</span>
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600">
                {verification.message || "Your enrolment is now active."}
              </p>
              {verification.enrollmentId && (
                <Link
                  href={`/student/my-courses/${verification.enrollmentId}`}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-semibold transition-colors"
                >
                  Go to My Course
                </Link>
              )}
            </>
          )}

          {verification.status === "pending" && (
            <>
              <div className="flex items-center gap-3 text-amber-600">
                <Clock className="w-7 h-7 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-[#09265D]">
                    Payment Pending Confirmation
                  </h2>
                  <p className="text-xs text-slate-500">
                    Order ID: <span className="font-mono">{verification.gatewayOrderId}</span>
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {verification.message ||
                  "We are waiting for final confirmation from Cashfree. Your enrolment will activate automatically once verified."}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void verifyOrder(verification.gatewayOrderId, true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Check Status Again
                </button>
                <Link
                  href="/student/my-courses"
                  className="inline-flex items-center px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors"
                >
                  Go to My Courses
                </Link>
              </div>
            </>
          )}

          {(verification.status === "failed" ||
            verification.status === "cancelled" ||
            verification.status === "created") && (
            <>
              <div className="flex items-center gap-3 text-red-600">
                <XCircle className="w-7 h-7 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-[#09265D]">
                    {verification.status === "failed"
                      ? "Payment Failed"
                      : "Payment Not Completed"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Order ID: <span className="font-mono">{verification.gatewayOrderId}</span>
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {verification.message ||
                  "Your enrolment has not been activated because payment was not completed."}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRetryCheckout}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  Retry Payment
                </button>
                <Link
                  href="/student/courses"
                  className="inline-flex items-center px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors"
                >
                  Browse Courses
                </Link>
              </div>
            </>
          )}
        </div>
      ) : order ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#09265D]">
                Payment Method
              </h2>
              {order.environment === "sandbox" && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wide">
                  Sandbox
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="w-full flex items-center gap-3 p-4 rounded-xl border border-[#2458CC] bg-[#F2F6FF] text-left">
                <CreditCard className="w-5 h-5 text-[#2458CC] shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#09265D]">
                    Cashfree Hosted Checkout
                  </p>
                  <p className="text-xs text-slate-500">
                    UPI, Cards, NetBanking, Wallets
                  </p>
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
              disabled={
                !order.cashfreeConfigured ||
                !order.paymentSessionId ||
                processing
              }
              onClick={handlePayWithCashfree}
              className="w-full py-3 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
            >
              {processing
                ? "Redirecting to Cashfree…"
                : `Pay ₹${order.amount.toLocaleString("en-IN")}`}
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
