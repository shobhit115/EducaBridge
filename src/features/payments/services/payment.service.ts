import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import {
  createRazorpayOrder,
  getRazorpayPublicKeyId,
  isRazorpayConfigured,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { PaymentDocument, PaymentGateway } from "@/models/payment";
import { activateEnrollmentForVerifiedPayment } from "@/features/enrollments/services/enrollment.service";
import type { CheckoutOrderDTO } from "../types/payment.types";

export {
  isRazorpayConfigured,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
};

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
  const gateway: PaymentGateway = "razorpay";

  const now = new Date();
  let gatewayOrderId: string | undefined;
  const razorpayReady = isRazorpayConfigured();

  if (razorpayReady) {
    const orderJson = await createRazorpayOrder({
      amountInRupees: amount,
      receipt: `eb_${batchObjId.toHexString().slice(-8)}_${Date.now()}`,
      notes: {
        studentId: params.studentId.toHexString(),
        courseId: courseObjId.toHexString(),
        batchId: batchObjId.toHexString(),
      },
    });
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
    paymentStatus: "created",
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
    razorpayKeyId: getRazorpayPublicKeyId(),
    razorpayConfigured: razorpayReady,
    configurationMessage: razorpayReady
      ? undefined
      : "Razorpay API credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured yet.",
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
