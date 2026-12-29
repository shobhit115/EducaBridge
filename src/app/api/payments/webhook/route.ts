import { NextResponse } from "next/server";
import { processCashfreeWebhookEvent } from "@/features/payments/services/payment.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const signature = request.headers.get("x-webhook-signature") || "";
    const timestamp = request.headers.get("x-webhook-timestamp") || "";
    const idempotencyKey = request.headers.get("x-idempotency-key");
    const rawBody = await request.text();

    const result = await processCashfreeWebhookEvent({
      rawBody,
      signature,
      timestamp,
      idempotencyKey,
    });

    return NextResponse.json(result.body, { status: result.statusCode });
  } catch (err) {
    console.error("payments/webhook error:", err);
    return NextResponse.json(
      { error: "Webhook processing error." },
      { status: 500 }
    );
  }
}
