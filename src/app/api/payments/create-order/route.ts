import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth/session";
import { createCheckoutOrder } from "@/features/payments/services/payment.service";
import type { PaymentGateway } from "@/models/payment";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json(
      { error: "Unauthorized. Please sign in as a student." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const courseId = String(body.courseId || "").trim();
    const batchId = String(body.batchId || "").trim();
    const gateway = String(body.gateway || "cashfree").trim().toLowerCase() as PaymentGateway;

    if (!courseId || !batchId) {
      return NextResponse.json(
        { error: "courseId and batchId are required." },
        { status: 400 }
      );
    }

    if (gateway !== "cashfree") {
      return NextResponse.json(
        { error: "Only Cashfree payments are supported." },
        { status: 400 }
      );
    }

    const order = await createCheckoutOrder({
      studentId: student.userDoc._id,
      studentName: student.userDoc.fullName || "EducaBridge Student",
      studentEmail: student.email,
      studentPhone: student.userDoc.phone,
      courseId,
      batchId,
      gateway,
    });

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (err) {
    console.error("payments/create-order POST error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to create checkout order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
