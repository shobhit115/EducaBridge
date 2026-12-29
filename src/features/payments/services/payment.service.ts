import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import {
  createCashfreeOrder,
  fetchCashfreeOrder,
  fetchCashfreeOrderPayments,
  generateCashfreeOrderId,
  getAppUrl,
  getCashfreeApiVersion,
  getCashfreeEnvironment,
  isCashfreeConfigured,
  normalizeCustomerPhone,
  verifyCashfreeWebhookSignature,
} from "@/lib/cashfree";
import {
  evaluateCashfreeWebhook,
  extractCashfreePaymentMethod,
  resolveCashfreeOrderOutcome,
  type CashfreeWebhookPayload,
} from "@/lib/cashfree/processor";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { PaymentDocument, PaymentGateway } from "@/models/payment";
import { activateEnrollmentForVerifiedPayment } from "@/features/enrollments/services/enrollment.service";
import type {
  CheckoutOrderDTO,
  PaymentVerificationResult,
} from "../types/payment.types";

export {
  getCashfreeApiVersion,
  getCashfreeEnvironment,
  isCashfreeConfigured,
  verifyCashfreeWebhookSignature,
};

export async function createCheckoutOrder(params: {
  studentId: ObjectId;
  studentName: string;
  studentEmail: string;
  studentPhone?: string | null;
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
  const existingEnrollment = await db
    .collection<EnrollmentDocument>("enrollments")
    .findOne({
      studentId: params.studentId,
      batchId: batchObjId,
      $or: [{ enrollmentStatus: "active" }, { status: "active" }],
    });
  if (existingEnrollment) {
    throw new Error("You are already enrolled in this batch.");
  }

  // 4. Prevent duplicate captured payment for the same batch
  const existingCapturedPayment = await db
    .collection<PaymentDocument>("payments")
    .findOne({
      studentId: params.studentId,
      batchId: batchObjId,
      paymentStatus: "captured",
    });
  if (existingCapturedPayment) {
    throw new Error("A verified payment already exists for this batch.");
  }

  // 5. Authoritative server-side price calculation (never trust client price)
  const baseFee =
    batch.price !== null && batch.price !== undefined
      ? batch.price
      : course.basePrice;
  const regFee = course.registrationFee ?? 0;
  const amount = Number(Math.max(0, Number(baseFee) + Number(regFee)).toFixed(2));
  const gateway: PaymentGateway = "cashfree";
  const environment = getCashfreeEnvironment();
  const cashfreeReady = isCashfreeConfigured();

  // If credentials are not configured yet (e.g. local dev before sandbox setup),
  // return the authoritative pricing summary without creating a fake gateway order.
  if (!cashfreeReady) {
    return {
      courseId: courseObjId.toHexString(),
      courseTitle: course.title,
      batchId: batchObjId.toHexString(),
      batchName: batch.batchName || batch.batchCode || "Batch",
      amount,
      currency: "INR",
      gateway,
      environment,
      cashfreeConfigured: false,
      configurationMessage:
        "Cashfree API credentials (CASHFREE_CLIENT_ID / CASHFREE_CLIENT_SECRET) are not configured yet. Add your Sandbox credentials in .env.local to test Hosted Checkout.",
    };
  }

  const normalizedPhone = normalizeCustomerPhone(params.studentPhone);
  if (!normalizedPhone) {
    throw new Error(
      "Please add a valid 10-digit phone number in your profile before proceeding to checkout."
    );
  }

  const gatewayOrderId = generateCashfreeOrderId(batchObjId.toHexString());
  const appUrl = getAppUrl();
  const returnUrl = `${appUrl}/student/checkout?courseId=${encodeURIComponent(
    courseObjId.toHexString()
  )}&batchId=${encodeURIComponent(batchObjId.toHexString())}&order_id={order_id}`;
  const notifyUrl = `${appUrl}/api/payments/webhook`;

  const cfOrder = await createCashfreeOrder({
    orderId: gatewayOrderId,
    amount,
    currency: "INR",
    customer: {
      id: params.studentId.toHexString(),
      name: params.studentName || "EducaBridge Student",
      email: params.studentEmail,
      phone: normalizedPhone,
    },
    returnUrl,
    notifyUrl,
    orderNote: `${course.title} — ${batch.batchName || batch.batchCode || "Batch"}`,
    orderTags: {
      studentId: params.studentId.toHexString(),
      courseId: courseObjId.toHexString(),
      batchId: batchObjId.toHexString(),
    },
  });

  const now = new Date();
  const paymentDoc: PaymentDocument = {
    studentId: params.studentId,
    courseId: courseObjId,
    batchId: batchObjId,
    amount,
    currency: "INR",
    gateway,
    gatewayEnvironment: environment,
    gatewayOrderId: cfOrder.order_id,
    cfOrderId:
      cfOrder.cf_order_id !== undefined ? String(cfOrder.cf_order_id) : undefined,
    paymentSessionId: cfOrder.payment_session_id,
    gatewayPaymentStatus: cfOrder.order_status || "ACTIVE",
    paymentStatus: "created",
    processedWebhookKeys: [],
    createdAt: now,
    updatedAt: now,
  };

  const insertRes = await db
    .collection<PaymentDocument>("payments")
    .insertOne(paymentDoc);

  return {
    paymentId: insertRes.insertedId.toHexString(),
    courseId: courseObjId.toHexString(),
    courseTitle: course.title,
    batchId: batchObjId.toHexString(),
    batchName: batch.batchName || batch.batchCode || "Batch",
    amount,
    currency: "INR",
    gateway,
    environment,
    gatewayOrderId: cfOrder.order_id,
    paymentSessionId: cfOrder.payment_session_id,
    cashfreeConfigured: true,
  };
}

/**
 * Verifies a Cashfree order server-to-server using Cashfree's Get Order & Get Payments APIs.
 * Never trusts client-side redirect parameters or statuses.
 */
export async function verifyAndSyncCashfreePayment(params: {
  studentId: ObjectId;
  gatewayOrderId: string;
}): Promise<PaymentVerificationResult> {
  const db = await getDb();
  const payments = db.collection<PaymentDocument>("payments");
  const payment = await payments.findOne({
    gatewayOrderId: params.gatewayOrderId,
    studentId: params.studentId,
  });

  if (!payment) {
    throw new Error("Payment order not found.");
  }

  // Idempotent return if already captured
  if (payment.paymentStatus === "captured") {
    const existingEnrollment = await db
      .collection<EnrollmentDocument>("enrollments")
      .findOne({
        studentId: payment.studentId,
        batchId: payment.batchId,
      });

    // Ensure enrollment is active even if a prior webhook/verify raced before activation
    let enrollmentId = existingEnrollment?._id?.toHexString();
    if (!existingEnrollment || existingEnrollment.enrollmentStatus !== "active") {
      const activated = await activateEnrollmentForVerifiedPayment({
        studentId: payment.studentId,
        courseId: payment.courseId,
        batchId: payment.batchId,
        paymentId: payment._id!,
      });
      enrollmentId = activated.enrollmentId;
    }

    return {
      status: "captured",
      gatewayPaymentStatus: payment.gatewayPaymentStatus || "SUCCESS",
      alreadyProcessed: true,
      enrollmentId,
      gatewayOrderId: params.gatewayOrderId,
      gatewayPaymentId: payment.gatewayPaymentId,
      message: "Payment verified and enrollment is active.",
    };
  }

  if (!isCashfreeConfigured()) {
    throw new Error(
      "Cashfree API credentials are not configured on the server."
    );
  }

  const [cfOrder, cfPayments] = await Promise.all([
    fetchCashfreeOrder(params.gatewayOrderId),
    fetchCashfreeOrderPayments(params.gatewayOrderId),
  ]);

  const decision = resolveCashfreeOrderOutcome({
    expectedAmount: payment.amount,
    expectedCurrency: payment.currency,
    order: cfOrder,
    payments: cfPayments,
  });

  const now = new Date();
  const selected = decision.selectedPayment;
  const cfPaymentId =
    selected?.cf_payment_id !== undefined && selected?.cf_payment_id !== null
      ? String(selected.cf_payment_id)
      : undefined;

  if (decision.amountMismatch || decision.currencyMismatch) {
    await payments.updateOne(
      { _id: payment._id, paymentStatus: { $ne: "captured" } },
      {
        $set: {
          gatewayPaymentStatus: decision.rawStatus,
          paymentMessage: decision.reason,
          updatedAt: now,
        },
      }
    );
    throw new Error(decision.reason || "Payment amount or currency mismatch.");
  }

  const updateFields: Partial<PaymentDocument> = {
    paymentStatus: decision.status,
    gatewayPaymentStatus: decision.rawStatus,
    paymentMethod: selected ? extractCashfreePaymentMethod(selected) : payment.paymentMethod,
    paymentMessage: selected?.payment_message || payment.paymentMessage,
    bankReference: selected?.bank_reference || payment.bankReference,
    updatedAt: now,
  };
  if (cfPaymentId) {
    updateFields.gatewayPaymentId = cfPaymentId;
  }

  if (decision.status === "captured") {
    updateFields.verifiedAt = now;
    await payments.updateOne(
      { _id: payment._id, paymentStatus: { $ne: "captured" } },
      { $set: updateFields }
    );

    const activated = await activateEnrollmentForVerifiedPayment({
      studentId: payment.studentId,
      courseId: payment.courseId,
      batchId: payment.batchId,
      paymentId: payment._id!,
    });

    return {
      status: "captured",
      gatewayPaymentStatus: decision.rawStatus,
      alreadyProcessed: !activated.created,
      enrollmentId: activated.enrollmentId,
      gatewayOrderId: params.gatewayOrderId,
      gatewayPaymentId: cfPaymentId,
      message: "Payment verified and enrollment activated.",
    };
  }

  // Non-success statuses: update payment history, NEVER activate enrollment.
  await payments.updateOne(
    { _id: payment._id, paymentStatus: { $nin: ["captured", "refunded"] } },
    { $set: updateFields }
  );

  const statusMessages: Record<string, string> = {
    pending:
      "Your payment is still pending confirmation from your bank/UPI app. Do not pay again yet—recheck shortly.",
    failed:
      selected?.payment_message || "Your payment failed. Please retry checkout.",
    cancelled:
      "The payment was cancelled or not completed. You can retry whenever you are ready.",
    created:
      "Payment has not been completed yet. Please finish checkout or retry.",
  };

  return {
    status: decision.status,
    gatewayPaymentStatus: decision.rawStatus,
    alreadyProcessed: false,
    gatewayOrderId: params.gatewayOrderId,
    gatewayPaymentId: cfPaymentId,
    message: statusMessages[decision.status] || "Payment is not verified yet.",
  };
}

/**
 * Processes an authenticated Cashfree webhook event idempotently.
 * Always verifies signature over raw request body before parsing JSON.
 */
export async function processCashfreeWebhookEvent(params: {
  rawBody: string;
  signature: string;
  timestamp: string;
  idempotencyKey?: string | null;
}): Promise<{
  statusCode: number;
  body: Record<string, unknown>;
}> {
  if (
    !verifyCashfreeWebhookSignature({
      rawBody: params.rawBody,
      signature: params.signature,
      timestamp: params.timestamp,
    })
  ) {
    return {
      statusCode: 401,
      body: { error: "Invalid webhook signature." },
    };
  }

  let payload: CashfreeWebhookPayload;
  try {
    payload = JSON.parse(params.rawBody) as CashfreeWebhookPayload;
  } catch {
    return {
      statusCode: 400,
      body: { error: "Invalid JSON payload." },
    };
  }

  const orderId =
    payload.data?.order?.order_id ||
    payload.data?.payment?.order_id ||
    payload.data?.refund?.order_id;

  if (!orderId) {
    // Acknowledge non-order events so Cashfree does not retry indefinitely.
    return {
      statusCode: 200,
      body: { received: true, ignored: true },
    };
  }

  const db = await getDb();
  const payments = db.collection<PaymentDocument>("payments");
  const payment = await payments.findOne({ gatewayOrderId: orderId });

  if (!payment) {
    // Unknown order ID (e.g. test ping from Cashfree dashboard) — acknowledge gracefully.
    return {
      statusCode: 200,
      body: { received: true, found: false },
    };
  }

  const decision = evaluateCashfreeWebhook({
    payload,
    idempotencyKeyHeader: params.idempotencyKey,
    existingPayment: {
      amount: payment.amount,
      currency: payment.currency,
      paymentStatus: payment.paymentStatus,
      processedWebhookKeys: payment.processedWebhookKeys,
    },
  });

  if (decision.action === "duplicate") {
    return {
      statusCode: 200,
      body: { received: true, duplicate: true },
    };
  }

  if (decision.action === "reject") {
    return {
      statusCode: 400,
      body: { error: decision.reason || "Webhook rejected." },
    };
  }

  const now = new Date();
  if (decision.action === "ignore" || !decision.nextStatus) {
    await payments.updateOne(
      { _id: payment._id },
      {
        $addToSet: { processedWebhookKeys: decision.eventKey },
        $set: { updatedAt: now },
      }
    );
    return {
      statusCode: 200,
      body: { received: true, ignored: true, reason: decision.reason },
    };
  }

  const updateSet: Partial<PaymentDocument> = {
    paymentStatus: decision.nextStatus,
    gatewayPaymentStatus: decision.rawStatus,
    gatewaySignature: params.signature,
    webhookEventId: decision.eventKey,
    webhookEventType: decision.eventType,
    updatedAt: now,
  };
  if (decision.gatewayPaymentId) {
    updateSet.gatewayPaymentId = decision.gatewayPaymentId;
  }
  if (decision.paymentMethod) {
    updateSet.paymentMethod = decision.paymentMethod;
  }
  if (decision.paymentMessage) {
    updateSet.paymentMessage = decision.paymentMessage;
  }
  if (decision.bankReference) {
    updateSet.bankReference = decision.bankReference;
  }
  if (decision.nextStatus === "captured") {
    updateSet.verifiedAt = now;
  }

  // Atomic conditional update prevents race conditions & duplicate state transitions.
  const filter =
    decision.nextStatus === "captured"
      ? { _id: payment._id }
      : decision.nextStatus === "refunded"
      ? { _id: payment._id }
      : { _id: payment._id, paymentStatus: { $nin: ["captured", "refunded"] as PaymentDocument["paymentStatus"][] } };

  await payments.updateOne(filter, {
    $set: updateSet,
    $addToSet: { processedWebhookKeys: decision.eventKey },
  });

  if (decision.shouldActivateEnrollment) {
    await activateEnrollmentForVerifiedPayment({
      studentId: payment.studentId,
      courseId: payment.courseId,
      batchId: payment.batchId,
      paymentId: payment._id!,
    });
  }

  return {
    statusCode: 200,
    body: {
      received: true,
      status: decision.nextStatus,
      enrollmentActivated: decision.shouldActivateEnrollment,
    },
  };
}
