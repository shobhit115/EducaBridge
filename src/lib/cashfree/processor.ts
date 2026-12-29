export interface CashfreeOrderSummary {
  cf_order_id?: string | number;
  order_id: string;
  order_amount: number;
  order_currency: string;
  order_status: string;
  payment_session_id?: string;
}

export interface CashfreePaymentSummary {
  cf_payment_id?: string | number;
  order_id?: string;
  payment_status?: string;
  payment_amount?: number;
  payment_currency?: string;
  payment_message?: string;
  payment_time?: string;
  bank_reference?: string | null;
  payment_group?: string | null;
  payment_method?: Record<string, unknown> | null;
}

export type NormalizedPaymentStatus =
  | "created"
  | "pending"
  | "authorized"
  | "captured"
  | "failed"
  | "cancelled"
  | "refunded";

export function mapCashfreePaymentStatus(rawStatus?: string | null): NormalizedPaymentStatus {
  const normalized = (rawStatus || "").trim().toUpperCase();
  switch (normalized) {
    case "SUCCESS":
    case "PAID":
      return "captured";
    case "PENDING":
      return "pending";
    case "FAILED":
      return "failed";
    case "USER_DROPPED":
    case "CANCELLED":
    case "VOID":
    case "EXPIRED":
      return "cancelled";
    case "REFUNDED":
      return "refunded";
    case "NOT_ATTEMPTED":
    case "ACTIVE":
    default:
      return "created";
  }
}

export function extractCashfreePaymentMethod(
  payment?: CashfreePaymentSummary | null
): string {
  if (!payment) return "cashfree";
  if (typeof payment.payment_group === "string" && payment.payment_group.trim()) {
    return payment.payment_group.trim().toLowerCase();
  }
  if (payment.payment_method && typeof payment.payment_method === "object") {
    const keys = Object.keys(payment.payment_method);
    if (keys.length > 0) return keys[0].toLowerCase();
  }
  return "cashfree";
}

export function amountsMatch(expected: number, actual?: number | null): boolean {
  if (typeof actual !== "number" || !Number.isFinite(actual)) return false;
  return Math.abs(Number(expected) - actual) < 0.01;
}

export interface OrderOutcomeDecision {
  status: NormalizedPaymentStatus;
  rawStatus: string;
  selectedPayment?: CashfreePaymentSummary;
  shouldActivateEnrollment: boolean;
  amountMismatch: boolean;
  currencyMismatch: boolean;
  reason?: string;
}

/**
 * Selects the authoritative payment outcome from Cashfree's Order & Payments API responses.
 * Priority: SUCCESS > PENDING > FAILED > USER_DROPPED/CANCELLED/VOID > NOT_ATTEMPTED.
 */
export function resolveCashfreeOrderOutcome(params: {
  expectedAmount: number;
  expectedCurrency: string;
  order?: CashfreeOrderSummary | null;
  payments: CashfreePaymentSummary[];
}): OrderOutcomeDecision {
  const { expectedAmount, expectedCurrency, order, payments } = params;

  const successAttempt = payments.find(
    (p) => (p.payment_status || "").toUpperCase() === "SUCCESS"
  );
  if (successAttempt) {
    const currency = (successAttempt.payment_currency || order?.order_currency || "").toUpperCase();
    const amount = successAttempt.payment_amount ?? order?.order_amount;
    const currencyMismatch = currency !== expectedCurrency.toUpperCase();
    const amountMismatch = !amountsMatch(expectedAmount, amount);

    if (currencyMismatch || amountMismatch) {
      return {
        status: "pending",
        rawStatus: "SUCCESS",
        selectedPayment: successAttempt,
        shouldActivateEnrollment: false,
        amountMismatch,
        currencyMismatch,
        reason: amountMismatch
          ? "Verified payment amount does not match expected course fee."
          : "Verified payment currency does not match INR.",
      };
    }

    return {
      status: "captured",
      rawStatus: "SUCCESS",
      selectedPayment: successAttempt,
      shouldActivateEnrollment: true,
      amountMismatch: false,
      currencyMismatch: false,
    };
  }

  const pendingAttempt = payments.find(
    (p) => (p.payment_status || "").toUpperCase() === "PENDING"
  );
  if (pendingAttempt) {
    return {
      status: "pending",
      rawStatus: "PENDING",
      selectedPayment: pendingAttempt,
      shouldActivateEnrollment: false,
      amountMismatch: false,
      currencyMismatch: false,
    };
  }

  const failedAttempt = payments.find(
    (p) => (p.payment_status || "").toUpperCase() === "FAILED"
  );
  if (failedAttempt) {
    return {
      status: "failed",
      rawStatus: "FAILED",
      selectedPayment: failedAttempt,
      shouldActivateEnrollment: false,
      amountMismatch: false,
      currencyMismatch: false,
    };
  }

  const droppedAttempt = payments.find((p) => {
    const st = (p.payment_status || "").toUpperCase();
    return st === "USER_DROPPED" || st === "CANCELLED" || st === "VOID";
  });
  if (droppedAttempt) {
    const rawStatus = (droppedAttempt.payment_status || "USER_DROPPED").toUpperCase();
    return {
      status: "cancelled",
      rawStatus,
      selectedPayment: droppedAttempt,
      shouldActivateEnrollment: false,
      amountMismatch: false,
      currencyMismatch: false,
    };
  }

  const orderStatus = (order?.order_status || "").toUpperCase();
  if (orderStatus === "EXPIRED" || orderStatus === "TERMINATED" || orderStatus === "CANCELLED") {
    return {
      status: "cancelled",
      rawStatus: orderStatus,
      shouldActivateEnrollment: false,
      amountMismatch: false,
      currencyMismatch: false,
    };
  }

  return {
    status: "created",
    rawStatus: orderStatus || "ACTIVE",
    shouldActivateEnrollment: false,
    amountMismatch: false,
    currencyMismatch: false,
  };
}

export interface CashfreeWebhookPayload {
  type?: string;
  event_time?: string;
  data?: {
    order?: {
      order_id?: string;
      order_amount?: number;
      order_currency?: string;
    };
    payment?: CashfreePaymentSummary;
    refund?: {
      refund_id?: string;
      cf_refund_id?: string | number;
      refund_status?: string;
      refund_amount?: number;
      order_id?: string;
    };
  };
}

export interface WebhookDecision {
  action: "ignore" | "duplicate" | "update" | "reject";
  eventKey: string;
  orderId?: string;
  eventType: string;
  nextStatus?: NormalizedPaymentStatus;
  rawStatus?: string;
  gatewayPaymentId?: string;
  paymentMethod?: string;
  paymentMessage?: string;
  bankReference?: string;
  shouldActivateEnrollment: boolean;
  reason?: string;
}

/**
 * Pure, testable webhook decision engine with idempotency, terminal-state protection,
 * and amount/currency verification.
 */
export function evaluateCashfreeWebhook(params: {
  payload: CashfreeWebhookPayload;
  idempotencyKeyHeader?: string | null;
  existingPayment: {
    amount: number;
    currency: string;
    paymentStatus: NormalizedPaymentStatus;
    processedWebhookKeys?: string[];
  };
}): WebhookDecision {
  const { payload, idempotencyKeyHeader, existingPayment } = params;
  const eventType = (payload.type || "").trim().toUpperCase();
  const order = payload.data?.order;
  const payment = payload.data?.payment;
  const refund = payload.data?.refund;

  const orderId = order?.order_id || payment?.order_id || refund?.order_id;
  const cfPaymentId =
    payment?.cf_payment_id !== undefined && payment?.cf_payment_id !== null
      ? String(payment.cf_payment_id)
      : undefined;
  const refundId =
    refund?.cf_refund_id !== undefined && refund?.cf_refund_id !== null
      ? String(refund.cf_refund_id)
      : refund?.refund_id;

  const eventKey =
    idempotencyKeyHeader?.trim() ||
    `${eventType}:${orderId || "unknown"}:${cfPaymentId || refundId || "none"}:${payload.event_time || ""}`;

  // 1. Idempotency check
  if (existingPayment.processedWebhookKeys?.includes(eventKey)) {
    return {
      action: "duplicate",
      eventKey,
      orderId,
      eventType,
      shouldActivateEnrollment: false,
      reason: "Webhook event already processed.",
    };
  }

  // 2. Handle refund webhook
  if (eventType === "REFUND_STATUS_WEBHOOK" && refund) {
    if ((refund.refund_status || "").toUpperCase() === "SUCCESS") {
      return {
        action: "update",
        eventKey,
        orderId,
        eventType,
        nextStatus: "refunded",
        rawStatus: "REFUNDED",
        shouldActivateEnrollment: false,
      };
    }
    return {
      action: "ignore",
      eventKey,
      orderId,
      eventType,
      shouldActivateEnrollment: false,
    };
  }

  // 3. Supported payment webhooks
  if (eventType === "PAYMENT_SUCCESS_WEBHOOK") {
    const rawStatus = (payment?.payment_status || "").toUpperCase();
    if (rawStatus !== "SUCCESS") {
      return {
        action: "ignore",
        eventKey,
        orderId,
        eventType,
        shouldActivateEnrollment: false,
        reason: `Unexpected status '${rawStatus}' on PAYMENT_SUCCESS_WEBHOOK.`,
      };
    }

    const currency = (payment?.payment_currency || order?.order_currency || "").toUpperCase();
    const amount = payment?.payment_amount ?? order?.order_amount;
    if (currency !== existingPayment.currency.toUpperCase()) {
      return {
        action: "reject",
        eventKey,
        orderId,
        eventType,
        shouldActivateEnrollment: false,
        reason: `Currency mismatch: expected ${existingPayment.currency}, got ${currency}.`,
      };
    }
    if (!amountsMatch(existingPayment.amount, amount)) {
      return {
        action: "reject",
        eventKey,
        orderId,
        eventType,
        shouldActivateEnrollment: false,
        reason: `Amount mismatch: expected ${existingPayment.amount}, got ${String(amount)}.`,
      };
    }

    return {
      action: "update",
      eventKey,
      orderId,
      eventType,
      nextStatus: "captured",
      rawStatus: "SUCCESS",
      gatewayPaymentId: cfPaymentId,
      paymentMethod: extractCashfreePaymentMethod(payment),
      paymentMessage: payment?.payment_message,
      bankReference: payment?.bank_reference || undefined,
      shouldActivateEnrollment: true,
    };
  }

  if (eventType === "PAYMENT_FAILED_WEBHOOK" || eventType === "PAYMENT_USER_DROPPED_WEBHOOK") {
    // Terminal state protection: never downgrade an already captured or refunded payment.
    if (
      existingPayment.paymentStatus === "captured" ||
      existingPayment.paymentStatus === "refunded"
    ) {
      return {
        action: "ignore",
        eventKey,
        orderId,
        eventType,
        shouldActivateEnrollment: false,
        reason: `Ignored ${eventType} because payment is already ${existingPayment.paymentStatus}.`,
      };
    }

    const isDropped = eventType === "PAYMENT_USER_DROPPED_WEBHOOK";
    return {
      action: "update",
      eventKey,
      orderId,
      eventType,
      nextStatus: isDropped ? "cancelled" : "failed",
      rawStatus: (payment?.payment_status || (isDropped ? "USER_DROPPED" : "FAILED")).toUpperCase(),
      gatewayPaymentId: cfPaymentId,
      paymentMethod: extractCashfreePaymentMethod(payment),
      paymentMessage: payment?.payment_message,
      bankReference: payment?.bank_reference || undefined,
      shouldActivateEnrollment: false,
    };
  }

  return {
    action: "ignore",
    eventKey,
    orderId,
    eventType,
    shouldActivateEnrollment: false,
  };
}
