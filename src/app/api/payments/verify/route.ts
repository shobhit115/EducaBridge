import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth/session";
import { verifyAndCaptureRazorpayPayment } from "@/features/payments/services/payment.service";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const gatewayOrderId = String(body.razorpay_order_id || body.gatewayOrderId || "").trim();
    const gatewayPaymentId = String(body.razorpay_payment_id || body.gatewayPaymentId || "").trim();
    const gatewaySignature = String(body.razorpay_signature || body.gatewaySignature || "").trim();

    if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
      return NextResponse.json(
        { error: "Missing Razorpay verification parameters." },
        { status: 400 }
      );
    }

    const result = await verifyAndCaptureRazorpayPayment({
      studentId: student.userDoc._id,
      gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature,
    });

    if (!result.alreadyProcessed) {
      await recordAuditLog({
        actorId: student.userDoc._id,
        actorEmail: student.email,
        actorRole: "student",
        action: "student.payment_verified_enrollment",
        targetCollection: "enrollments",
        targetId: result.enrollmentId,
        metadata: { gatewayOrderId, gatewayPaymentId },
      });
    }

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error("payments/verify POST error:", err);
    const message = err instanceof Error ? err.message : "Payment verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
