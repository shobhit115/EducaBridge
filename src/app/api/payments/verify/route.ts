import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth/session";
import { verifyAndSyncCashfreePayment } from "@/features/payments/services/payment.service";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

async function handleVerify(orderId: string) {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!orderId) {
    return NextResponse.json(
      { error: "Missing Cashfree order_id parameter." },
      { status: 400 }
    );
  }

  try {
    const result = await verifyAndSyncCashfreePayment({
      studentId: student.userDoc._id,
      gatewayOrderId: orderId,
    });

    if (result.status === "captured" && !result.alreadyProcessed) {
      await recordAuditLog({
        actorId: student.userDoc._id,
        actorEmail: student.email,
        actorRole: "student",
        action: "student.payment_verified_enrollment",
        targetCollection: "enrollments",
        targetId: result.enrollmentId,
        metadata: {
          gateway: "cashfree",
          gatewayOrderId: result.gatewayOrderId,
          gatewayPaymentId: result.gatewayPaymentId,
        },
      });
    }

    return NextResponse.json({ success: result.status === "captured", ...result });
  } catch (err) {
    console.error("payments/verify error:", err);
    const message =
      err instanceof Error ? err.message : "Payment verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const orderId = String(body.order_id || body.gatewayOrderId || "").trim();
  return handleVerify(orderId);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = String(
    searchParams.get("order_id") || searchParams.get("gatewayOrderId") || ""
  ).trim();
  return handleVerify(orderId);
}
