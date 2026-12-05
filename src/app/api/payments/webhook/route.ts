import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import type { PaymentDocument } from "@/models/payment";
import { verifyRazorpayWebhookSignature } from "@/features/payments/services/payment.service";
import { activateEnrollmentForVerifiedPayment } from "@/features/enrollments/services/enrollment.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const signature = request.headers.get("x-razorpay-signature") || "";
    const rawBody = await request.text();

    if (!signature || !verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            method?: string;
          };
        };
      };
    };

    const eventId = request.headers.get("x-razorpay-event-id") || undefined;
    const entity = payload.payload?.payment?.entity;

    if (
      (payload.event === "payment.captured" || payload.event === "order.paid") &&
      entity?.order_id &&
      entity?.id
    ) {
      const db = await getDb();
      const payments = db.collection<PaymentDocument>("payments");
      const payment = await payments.findOne({ gatewayOrderId: entity.order_id });

      if (payment && payment.paymentStatus !== "captured") {
        const now = new Date();
        await payments.updateOne(
          { _id: payment._id, paymentStatus: { $ne: "captured" } },
          {
            $set: {
              paymentStatus: "captured",
              gatewayPaymentId: entity.id,
              paymentMethod: entity.method || "razorpay",
              webhookEventId: eventId,
              verifiedAt: now,
              updatedAt: now,
            },
          }
        );

        await activateEnrollmentForVerifiedPayment({
          studentId: payment.studentId,
          courseId: payment.courseId,
          batchId: payment.batchId,
          paymentId: payment._id!,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("payments/webhook error:", err);
    return NextResponse.json({ error: "Webhook processing error." }, { status: 500 });
  }
}
