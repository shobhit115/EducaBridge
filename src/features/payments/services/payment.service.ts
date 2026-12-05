import crypto from "crypto";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { PaymentDocument, PaymentGateway } from "@/models/payment";
import { activateEnrollmentForVerifiedPayment } from "@/features/enrollments/services/enrollment.service";
import type { CheckoutOrderDTO } from "../types/payment.types";

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

export function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const providedBuf = Buffer.from(params.signature, "hex");
  return (
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf)
  );
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const providedBuf = Buffer.from(signature, "hex");
  return (
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf)
  );
}

export async function createCheckoutOrder(params: {
  studentId: ObjectId;
  courseId: string;
  batchId: string;
  gateway?: PaymentGateway;
}): Promise<CheckoutOrderDTO> {
  if (!ObjectId.isValid(params.courseId) || !ObjectId.isValid(params.batchId)) {
    throw new Error("Invalid courseId or batchId.");
  }

  const db = await getDb();
  const courseObjId = new ObjectId(params.courseId);
  const batchObjId = new ObjectId(params.batchId);

  // 1. Verify published course
  const course = await db
    .collection<CourseDocument>("courses")
    .findOne({ _id: courseObjId, status: "published" });
  if (!course) {
    throw new Error("Course is not available for purchase.");
  }

  // 2. Verify batch belongs to course, is open, and has seats
  const batch = await db
    .collection<BatchDocument>("batches")
    .findOne({ _id: batchObjId, courseId: courseObjId });
  if (!batch) {
    throw new Error("Selected batch does not belong to this course.");
  }
  if (batch.status !== "open") {
    throw new Error(`This batch is currently ${batch.status} and not open for enrollment.`);
  }
  if ((batch.enrolledCount ?? 0) >= (batch.capacity ?? 15)) {
    throw new Error("This batch is full.");
  }

  // 3. Prevent duplicate active enrollment
  const existingEnrollment = await db.collection<EnrollmentDocument>("enrollments").findOne({
    studentId: params.studentId,
    batchId: batchObjId,
    $or: [{ enrollmentStatus: "active" }, { status: "active" }],
  });
  if (existingEnrollment) {
    throw new Error("You are already enrolled in this batch.");
  }

  // 4. Authoritative server-side price calculation
  const baseFee = batch.price !== null && batch.price !== undefined ? batch.price : course.basePrice;
  const regFee = course.registrationFee ?? 0;
  const amount = Math.max(0, Number(baseFee) + Number(regFee));
  const gateway: PaymentGateway = params.gateway ?? "razorpay";

  const now = new Date();
  let gatewayOrderId: string | undefined;
  const razorpayReady = isRazorpayConfigured();

  if (gateway === "razorpay" && razorpayReady) {
    const keyId = process.env.RAZORPAY_KEY_ID!.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Math.round(amount * 100), // paise
        currency: "INR",
        receipt: `eb_${batchObjId.toHexString().slice(-8)}_${Date.now()}`,
        notes: {
          studentId: params.studentId.toHexString(),
          courseId: courseObjId.toHexString(),
          batchId: batchObjId.toHexString(),
        },
      }),
    });

    if (!orderRes.ok) {
      const errText = await orderRes.text();
      throw new Error(`Razorpay order creation failed: ${errText}`);
    }

    const orderJson = (await orderRes.json()) as { id: string };
    gatewayOrderId = orderJson.id;
  }

  const paymentDoc: PaymentDocument = {
    studentId: params.studentId,
    courseId: courseObjId,
    batchId: batchObjId,
    amount,
    currency: "INR",
    gateway,
    gatewayOrderId,
    paymentStatus:
      gateway === "razorpay" ? "created" : "pending_manual_approval",
    createdAt: now,
    updatedAt: now,
  };

  const insertRes = await db.collection<PaymentDocument>("payments").insertOne(paymentDoc);

  return {
    paymentId: insertRes.insertedId.toHexString(),
    courseId: courseObjId.toHexString(),
    courseTitle: course.title,
    batchId: batchObjId.toHexString(),
    batchName: batch.batchName || batch.batchCode || "Batch",
    amount,
    currency: "INR",
    gateway,
    gatewayOrderId,
    razorpayKeyId: razorpayReady ? process.env.RAZORPAY_KEY_ID?.trim() : undefined,
    razorpayConfigured: razorpayReady,
    configurationMessage: razorpayReady
      ? undefined
      : "Razorpay API credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured yet. Pending order saved for architecture verification or manual UPI/bank approval.",
  };
}

export async function verifyAndCaptureRazorpayPayment(params: {
  studentId: ObjectId;
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
}): Promise<{ alreadyProcessed: boolean; enrollmentId: string }> {
  if (
    !verifyRazorpaySignature({
      orderId: params.gatewayOrderId,
      paymentId: params.gatewayPaymentId,
      signature: params.gatewaySignature,
    })
  ) {
    throw new Error("Invalid payment signature.");
  }

  const db = await getDb();
  const payments = db.collection<PaymentDocument>("payments");
  const payment = await payments.findOne({
    gatewayOrderId: params.gatewayOrderId,
    studentId: params.studentId,
  });

  if (!payment) {
    throw new Error("Payment order not found.");
  }

  if (payment.paymentStatus === "captured") {
    const existingEnrollment = await db.collection<EnrollmentDocument>("enrollments").findOne({
      studentId: payment.studentId,
      batchId: payment.batchId,
    });
    return {
      alreadyProcessed: true,
      enrollmentId: existingEnrollment?._id?.toHexString() ?? "",
    };
  }

  const now = new Date();
  await payments.updateOne(
    { _id: payment._id, paymentStatus: { $ne: "captured" } },
    {
      $set: {
        paymentStatus: "captured",
        gatewayPaymentId: params.gatewayPaymentId,
        gatewaySignature: params.gatewaySignature,
        paymentMethod: "razorpay",
        verifiedAt: now,
        updatedAt: now,
      },
    }
  );

  const enrollment = await activateEnrollmentForVerifiedPayment({
    studentId: payment.studentId,
    courseId: payment.courseId,
    batchId: payment.batchId,
    paymentId: payment._id!,
  });

  return {
    alreadyProcessed: false,
    enrollmentId: enrollment.enrollmentId,
  };
}

export async function approveManualPayment(params: {
  paymentId: string;
  adminId?: ObjectId | null;
}): Promise<{ enrollmentId: string }> {
  if (!ObjectId.isValid(params.paymentId)) {
    throw new Error("Invalid paymentId.");
  }
  const db = await getDb();
  const now = new Date();
  const payment = await db.collection<PaymentDocument>("payments").findOneAndUpdate(
    {
      _id: new ObjectId(params.paymentId),
      paymentStatus: "pending_manual_approval",
    },
    {
      $set: {
        paymentStatus: "captured",
        approvedByAdminId: params.adminId ?? null,
        verifiedAt: now,
        updatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  if (!payment) {
    throw new Error("Pending manual payment not found or already processed.");
  }

  const enrollment = await activateEnrollmentForVerifiedPayment({
    studentId: payment.studentId,
    courseId: payment.courseId,
    batchId: payment.batchId,
    paymentId: payment._id!,
  });

  return { enrollmentId: enrollment.enrollmentId };
}
