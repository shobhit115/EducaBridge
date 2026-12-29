import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";
import {
  CASHFREE_PRODUCTION_BASE_URL,
  CASHFREE_SANDBOX_BASE_URL,
  DEFAULT_CASHFREE_API_VERSION,
  computeCashfreeWebhookSignature,
  createCashfreeOrder,
  generateCashfreeOrderId,
  getCashfreeApiVersion,
  getCashfreeBaseUrl,
  getCashfreeEnvironment,
  isCashfreeConfigured,
  normalizeCustomerPhone,
  verifyCashfreeWebhookSignature,
} from "../src/lib/cashfree/index.ts";
import {
  evaluateCashfreeWebhook,
  mapCashfreePaymentStatus,
  resolveCashfreeOrderOutcome,
} from "../src/lib/cashfree/processor.ts";

const ENV_KEYS = [
  "CASHFREE_ENVIRONMENT",
  "CASHFREE_CLIENT_ID",
  "CASHFREE_CLIENT_SECRET",
  "CASHFREE_API_VERSION",
  "NEXT_PUBLIC_APP_URL",
];

function snapshotEnv() {
  const snap = {};
  for (const key of ENV_KEYS) {
    snap[key] = process.env[key];
  }
  return snap;
}

function restoreEnv(snap) {
  for (const key of ENV_KEYS) {
    if (snap[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = snap[key];
    }
  }
}

describe("Cashfree configuration & helpers", () => {
  let savedEnv;

  beforeEach(() => {
    savedEnv = snapshotEnv();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  afterEach(() => {
    restoreEnv(savedEnv);
  });

  it("defaults safely to sandbox environment when unset or unrecognized", () => {
    assert.equal(getCashfreeEnvironment(), "sandbox");
    assert.equal(getCashfreeBaseUrl(), CASHFREE_SANDBOX_BASE_URL);

    process.env.CASHFREE_ENVIRONMENT = "staging";
    assert.equal(getCashfreeEnvironment(), "sandbox");
    assert.equal(getCashfreeBaseUrl(), CASHFREE_SANDBOX_BASE_URL);

    process.env.CASHFREE_ENVIRONMENT = "prod";
    assert.equal(getCashfreeEnvironment(), "sandbox");

    process.env.CASHFREE_ENVIRONMENT = "production";
    assert.equal(getCashfreeEnvironment(), "production");
    assert.equal(getCashfreeBaseUrl(), CASHFREE_PRODUCTION_BASE_URL);
  });

  it("uses default Cashfree API version unless overridden", () => {
    assert.equal(getCashfreeApiVersion(), DEFAULT_CASHFREE_API_VERSION);
    process.env.CASHFREE_API_VERSION = "2023-08-01";
    assert.equal(getCashfreeApiVersion(), "2023-08-01");
  });

  it("reports configured status only when both client ID and secret are set", () => {
    assert.equal(isCashfreeConfigured(), false);
    process.env.CASHFREE_CLIENT_ID = "test_id";
    assert.equal(isCashfreeConfigured(), false);
    process.env.CASHFREE_CLIENT_SECRET = "test_secret";
    assert.equal(isCashfreeConfigured(), true);
  });

  it("generates unique Cashfree-compliant order IDs (3-45 chars, safe charset)", () => {
    const id1 = generateCashfreeOrderId("65f1a2b3c4d5e6f7a8b9c0d1");
    const id2 = generateCashfreeOrderId("65f1a2b3c4d5e6f7a8b9c0d1");
    assert.notEqual(id1, id2);
    assert.ok(id1.length >= 3 && id1.length <= 45);
    assert.match(id1, /^[a-zA-Z0-9_-]+$/);
  });

  it("normalizes Indian phone numbers to 10 digits", () => {
    assert.equal(normalizeCustomerPhone("+91 98765 43210"), "9876543210");
    assert.equal(normalizeCustomerPhone("09876543210"), "9876543210");
    assert.equal(normalizeCustomerPhone("9876543210"), "9876543210");
    assert.equal(normalizeCustomerPhone("12345"), null);
    assert.equal(normalizeCustomerPhone(""), null);
  });

  it("maps Cashfree payment statuses accurately", () => {
    assert.equal(mapCashfreePaymentStatus("SUCCESS"), "captured");
    assert.equal(mapCashfreePaymentStatus("PENDING"), "pending");
    assert.equal(mapCashfreePaymentStatus("FAILED"), "failed");
    assert.equal(mapCashfreePaymentStatus("USER_DROPPED"), "cancelled");
    assert.equal(mapCashfreePaymentStatus("CANCELLED"), "cancelled");
    assert.equal(mapCashfreePaymentStatus("NOT_ATTEMPTED"), "created");
    assert.equal(mapCashfreePaymentStatus("REFUNDED"), "refunded");
  });
});

describe("Cashfree order creation API client (mocked fetch)", () => {
  let savedEnv;
  let originalFetch;

  beforeEach(() => {
    savedEnv = snapshotEnv();
    originalFetch = global.fetch;
    process.env.CASHFREE_ENVIRONMENT = "sandbox";
    process.env.CASHFREE_CLIENT_ID = "mock_sandbox_client_id";
    process.env.CASHFREE_CLIENT_SECRET = "mock_sandbox_client_secret";
    process.env.CASHFREE_API_VERSION = "2025-01-01";
  });

  afterEach(() => {
    global.fetch = originalFetch;
    restoreEnv(savedEnv);
  });

  it("sends required headers to sandbox endpoint and omits HTTP notify_url", async () => {
    let capturedUrl = "";
    let capturedHeaders = {};
    let capturedBody = null;

    global.fetch = async (url, init) => {
      capturedUrl = String(url);
      capturedHeaders = init?.headers || {};
      capturedBody = JSON.parse(String(init?.body || "{}"));
      return new Response(
        JSON.stringify({
          cf_order_id: 987654321,
          order_id: "eb_a8b9c0d1_1735500000_abcdef",
          order_amount: 4999,
          order_currency: "INR",
          order_status: "ACTIVE",
          payment_session_id: "session_mock_12345",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const res = await createCashfreeOrder({
      orderId: "eb_a8b9c0d1_1735500000_abcdef",
      amount: 4999,
      currency: "INR",
      customer: {
        id: "student_1",
        name: "Ananya Sharma",
        email: "ananya@example.com",
        phone: "9876543210",
      },
      returnUrl: "http://localhost:3000/student/checkout?order_id={order_id}",
      notifyUrl: "http://localhost:3000/api/payments/webhook",
    });

    assert.equal(capturedUrl, "https://sandbox.cashfree.com/pg/orders");
    assert.equal(capturedHeaders["x-api-version"], "2025-01-01");
    assert.equal(capturedHeaders["x-client-id"], "mock_sandbox_client_id");
    assert.equal(capturedHeaders["x-client-secret"], "mock_sandbox_client_secret");
    assert.equal(capturedBody.order_amount, 4999);
    assert.equal(capturedBody.order_meta.notify_url, undefined);
    assert.equal(res.payment_session_id, "session_mock_12345");
  });

  it("includes notify_url when HTTPS URL is provided", async () => {
    let capturedBody = null;
    global.fetch = async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body || "{}"));
      return new Response(
        JSON.stringify({
          order_id: "eb_123",
          order_amount: 1000,
          order_currency: "INR",
          order_status: "ACTIVE",
          payment_session_id: "session_https",
        }),
        { status: 200 }
      );
    };

    await createCashfreeOrder({
      orderId: "eb_123",
      amount: 1000,
      customer: {
        id: "student_1",
        name: "Test User",
        email: "test@example.com",
        phone: "9876543210",
      },
      returnUrl: "https://educabridge.example/student/checkout?order_id={order_id}",
      notifyUrl: "https://educabridge.example/api/payments/webhook",
    });

    assert.equal(
      capturedBody.order_meta.notify_url,
      "https://educabridge.example/api/payments/webhook"
    );
  });
});

describe("Cashfree webhook signature verification", () => {
  const secret = "cf_test_webhook_secret_key";
  const nowMs = 1_735_500_000_000;
  const timestamp = String(nowMs);
  const rawBody = JSON.stringify({
    type: "PAYMENT_SUCCESS_WEBHOOK",
    data: {
      order: { order_id: "eb_order_1", order_amount: 4999.0, order_currency: "INR" },
      payment: { cf_payment_id: "111222", payment_status: "SUCCESS", payment_amount: 4999.0 },
    },
  });

  it("accepts a valid HMAC-SHA256 Base64 signature within replay window", () => {
    const signature = computeCashfreeWebhookSignature(rawBody, timestamp, secret);
    assert.equal(
      verifyCashfreeWebhookSignature({
        rawBody,
        signature,
        timestamp,
        secret,
        nowMs: nowMs + 30_000,
      }),
      true
    );
  });

  it("rejects an invalid signature", () => {
    assert.equal(
      verifyCashfreeWebhookSignature({
        rawBody,
        signature: "invalid-signature-base64==",
        timestamp,
        secret,
        nowMs,
      }),
      false
    );
  });

  it("rejects a tampered raw body even with a previously valid signature", () => {
    const signature = computeCashfreeWebhookSignature(rawBody, timestamp, secret);
    const tampered = rawBody.replace("4999", "1");
    assert.equal(
      verifyCashfreeWebhookSignature({
        rawBody: tampered,
        signature,
        timestamp,
        secret,
        nowMs,
      }),
      false
    );
  });

  it("rejects stale timestamps outside the replay window", () => {
    const staleTs = String(nowMs - 10 * 60 * 1000);
    const signature = computeCashfreeWebhookSignature(rawBody, staleTs, secret);
    assert.equal(
      verifyCashfreeWebhookSignature({
        rawBody,
        signature,
        timestamp: staleTs,
        secret,
        maxAgeSeconds: 300,
        nowMs,
      }),
      false
    );
  });

  it("rejects missing headers or empty body", () => {
    assert.equal(
      verifyCashfreeWebhookSignature({ rawBody: "", signature: "abc", timestamp, secret, nowMs }),
      false
    );
    assert.equal(
      verifyCashfreeWebhookSignature({ rawBody, signature: "", timestamp, secret, nowMs }),
      false
    );
    assert.equal(
      verifyCashfreeWebhookSignature({ rawBody, signature: "abc", timestamp: "", secret, nowMs }),
      false
    );
  });
});

describe("Cashfree order outcome & webhook decision logic", () => {
  it("activates enrolment only on verified SUCCESS matching amount and currency", () => {
    const outcome = resolveCashfreeOrderOutcome({
      expectedAmount: 4999,
      expectedCurrency: "INR",
      order: { order_id: "eb_1", order_amount: 4999, order_currency: "INR", order_status: "PAID" },
      payments: [
        { cf_payment_id: "p1", payment_status: "FAILED", payment_amount: 4999, payment_currency: "INR" },
        { cf_payment_id: "p2", payment_status: "SUCCESS", payment_amount: 4999, payment_currency: "INR", payment_group: "upi" },
      ],
    });
    assert.equal(outcome.status, "captured");
    assert.equal(outcome.shouldActivateEnrollment, true);
    assert.equal(String(outcome.selectedPayment?.cf_payment_id), "p2");
  });

  it("refuses activation on amount mismatch", () => {
    const outcome = resolveCashfreeOrderOutcome({
      expectedAmount: 4999,
      expectedCurrency: "INR",
      order: { order_id: "eb_1", order_amount: 100, order_currency: "INR", order_status: "PAID" },
      payments: [
        { cf_payment_id: "p1", payment_status: "SUCCESS", payment_amount: 100, payment_currency: "INR" },
      ],
    });
    assert.equal(outcome.amountMismatch, true);
    assert.equal(outcome.shouldActivateEnrollment, false);
  });

  it("does not activate enrolment for PENDING, FAILED, or USER_DROPPED", () => {
    const pending = resolveCashfreeOrderOutcome({
      expectedAmount: 4999,
      expectedCurrency: "INR",
      payments: [{ payment_status: "PENDING" }],
    });
    assert.equal(pending.status, "pending");
    assert.equal(pending.shouldActivateEnrollment, false);

    const failed = resolveCashfreeOrderOutcome({
      expectedAmount: 4999,
      expectedCurrency: "INR",
      payments: [{ payment_status: "FAILED" }],
    });
    assert.equal(failed.status, "failed");
    assert.equal(failed.shouldActivateEnrollment, false);

    const dropped = resolveCashfreeOrderOutcome({
      expectedAmount: 4999,
      expectedCurrency: "INR",
      payments: [{ payment_status: "USER_DROPPED" }],
    });
    assert.equal(dropped.status, "cancelled");
    assert.equal(dropped.shouldActivateEnrollment, false);
  });

  it("evaluates success webhook and blocks duplicate deliveries", () => {
    const payload = {
      type: "PAYMENT_SUCCESS_WEBHOOK",
      event_time: "2026-12-30T00:00:00+05:30",
      data: {
        order: { order_id: "eb_1", order_amount: 4999, order_currency: "INR" },
        payment: {
          cf_payment_id: "cf_999",
          payment_status: "SUCCESS",
          payment_amount: 4999,
          payment_currency: "INR",
          payment_group: "upi",
        },
      },
    };

    const first = evaluateCashfreeWebhook({
      payload,
      idempotencyKeyHeader: "idem-001",
      existingPayment: {
        amount: 4999,
        currency: "INR",
        paymentStatus: "created",
        processedWebhookKeys: [],
      },
    });
    assert.equal(first.action, "update");
    assert.equal(first.nextStatus, "captured");
    assert.equal(first.shouldActivateEnrollment, true);

    const duplicate = evaluateCashfreeWebhook({
      payload,
      idempotencyKeyHeader: "idem-001",
      existingPayment: {
        amount: 4999,
        currency: "INR",
        paymentStatus: "captured",
        processedWebhookKeys: ["idem-001"],
      },
    });
    assert.equal(duplicate.action, "duplicate");
    assert.equal(duplicate.shouldActivateEnrollment, false);
  });

  it("handles failed/dropped webhooks without activating enrolment or downgrading captured payments", () => {
    const failedPayload = {
      type: "PAYMENT_FAILED_WEBHOOK",
      data: {
        order: { order_id: "eb_1", order_amount: 4999, order_currency: "INR" },
        payment: { cf_payment_id: "cf_1", payment_status: "FAILED" },
      },
    };

    const onCreated = evaluateCashfreeWebhook({
      payload: failedPayload,
      idempotencyKeyHeader: "idem-fail-1",
      existingPayment: { amount: 4999, currency: "INR", paymentStatus: "created" },
    });
    assert.equal(onCreated.action, "update");
    assert.equal(onCreated.nextStatus, "failed");
    assert.equal(onCreated.shouldActivateEnrollment, false);

    const afterCapture = evaluateCashfreeWebhook({
      payload: failedPayload,
      idempotencyKeyHeader: "idem-fail-2",
      existingPayment: { amount: 4999, currency: "INR", paymentStatus: "captured" },
    });
    assert.equal(afterCapture.action, "ignore");
    assert.equal(afterCapture.shouldActivateEnrollment, false);
  });

  it("rejects success webhook when amount does not match database order", () => {
    const decision = evaluateCashfreeWebhook({
      payload: {
        type: "PAYMENT_SUCCESS_WEBHOOK",
        data: {
          order: { order_id: "eb_1", order_amount: 10, order_currency: "INR" },
          payment: {
            cf_payment_id: "cf_tamper",
            payment_status: "SUCCESS",
            payment_amount: 10,
            payment_currency: "INR",
          },
        },
      },
      idempotencyKeyHeader: "idem-tamper",
      existingPayment: { amount: 4999, currency: "INR", paymentStatus: "created" },
    });
    assert.equal(decision.action, "reject");
    assert.equal(decision.shouldActivateEnrollment, false);
  });
});
