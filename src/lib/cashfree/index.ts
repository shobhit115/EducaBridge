import crypto from "crypto";

export type CashfreeEnvironment = "sandbox" | "production";

export const DEFAULT_CASHFREE_API_VERSION = "2025-01-01";
export const CASHFREE_SANDBOX_BASE_URL = "https://sandbox.cashfree.com/pg";
export const CASHFREE_PRODUCTION_BASE_URL = "https://api.cashfree.com/pg";

export function getCashfreeEnvironment(): CashfreeEnvironment {
  const raw = process.env.CASHFREE_ENVIRONMENT?.trim().toLowerCase();
  // Fail-safe default: only switch to production when explicitly configured.
  return raw === "production" ? "production" : "sandbox";
}

export function getCashfreeApiVersion(): string {
  return process.env.CASHFREE_API_VERSION?.trim() || DEFAULT_CASHFREE_API_VERSION;
}

export function getCashfreeBaseUrl(
  env: CashfreeEnvironment = getCashfreeEnvironment()
): string {
  return env === "production"
    ? CASHFREE_PRODUCTION_BASE_URL
    : CASHFREE_SANDBOX_BASE_URL;
}

export function getAppUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.BETTER_AUTH_URL?.trim() ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

function getCashfreeCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.CASHFREE_CLIENT_ID?.trim();
  const clientSecret = process.env.CASHFREE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return null;
  }
  return { clientId, clientSecret };
}

export function isCashfreeConfigured(): boolean {
  return getCashfreeCredentials() !== null;
}

export function getCashfreeHeaders(): Record<string, string> {
  const creds = getCashfreeCredentials();
  if (!creds) {
    throw new Error(
      "Cashfree API credentials (CASHFREE_CLIENT_ID / CASHFREE_CLIENT_SECRET) are not configured."
    );
  }
  return {
    "Content-Type": "application/json",
    "x-api-version": getCashfreeApiVersion(),
    "x-client-id": creds.clientId,
    "x-client-secret": creds.clientSecret,
  };
}

/**
 * Generates a Cashfree-compliant unique order_id (3-45 chars, alphanumeric + underscore/hyphen).
 */
export function generateCashfreeOrderId(seed: string): string {
  const cleanSeed = seed.replace(/[^a-zA-Z0-9]/g, "").slice(-8) || "order";
  const ts = Date.now().toString();
  const rand = crypto.randomBytes(3).toString("hex");
  return `eb_${cleanSeed}_${ts}_${rand}`.slice(0, 45);
}

/**
 * Normalizes an Indian mobile number to 10 digits for Cashfree customer_details.customer_phone.
 * Returns null if the number cannot be safely normalized.
 */
export function normalizeCustomerPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length > 12 && digits.startsWith("91")) {
    const trimmed = digits.slice(digits.length - 10);
    return trimmed.length === 10 ? trimmed : null;
  }
  return null;
}

/**
 * Computes Cashfree webhook HMAC-SHA256 Base64 signature over `${timestamp}${rawBody}`.
 */
export function computeCashfreeWebhookSignature(
  rawBody: string,
  timestamp: string,
  secret: string
): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}${rawBody}`)
    .digest("base64");
}

/**
 * Verifies a Cashfree webhook signature using constant-time comparison and optional replay-window check.
 */
export function verifyCashfreeWebhookSignature(params: {
  rawBody: string;
  signature: string;
  timestamp: string;
  secret?: string;
  maxAgeSeconds?: number;
  nowMs?: number;
}): boolean {
  const secret = params.secret ?? process.env.CASHFREE_CLIENT_SECRET?.trim();
  if (!secret || !params.signature || !params.timestamp || !params.rawBody) {
    return false;
  }

  const maxAgeSeconds = params.maxAgeSeconds ?? 300;
  if (maxAgeSeconds > 0) {
    const parsedTs = Number(params.timestamp);
    if (!Number.isFinite(parsedTs) || parsedTs <= 0) {
      return false;
    }
    const tsMs = parsedTs > 1e12 ? parsedTs : parsedTs * 1000;
    const nowMs = params.nowMs ?? Date.now();
    if (Math.abs(nowMs - tsMs) > maxAgeSeconds * 1000) {
      return false;
    }
  }

  const expected = computeCashfreeWebhookSignature(
    params.rawBody,
    params.timestamp,
    secret
  );

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(params.signature.trim(), "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export interface CashfreeOrderResponse {
  cf_order_id?: string | number;
  order_id: string;
  order_amount: number;
  order_currency: string;
  order_status: string;
  payment_session_id?: string;
}

export interface CashfreePaymentEntity {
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

export async function createCashfreeOrder(params: {
  orderId: string;
  amount: number;
  currency?: "INR";
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  returnUrl: string;
  notifyUrl?: string;
  orderNote?: string;
  orderTags?: Record<string, string>;
}): Promise<CashfreeOrderResponse> {
  const baseUrl = getCashfreeBaseUrl();
  const headers = getCashfreeHeaders();

  const orderMeta: Record<string, string> = {
    return_url: params.returnUrl,
  };
  // Cashfree requires publicly reachable HTTPS for notify_url.
  if (params.notifyUrl && params.notifyUrl.startsWith("https://")) {
    orderMeta.notify_url = params.notifyUrl;
  }

  const payload = {
    order_id: params.orderId,
    order_amount: Number(params.amount.toFixed(2)),
    order_currency: params.currency ?? "INR",
    customer_details: {
      customer_id: params.customer.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 50),
      customer_name: params.customer.name.slice(0, 100),
      customer_email: params.customer.email,
      customer_phone: params.customer.phone,
    },
    order_meta: orderMeta,
    order_note: params.orderNote?.slice(0, 200),
    order_tags: params.orderTags,
  };

  const res = await fetch(`${baseUrl}/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Cashfree order creation failed (${res.status}): ${errText || res.statusText}`
    );
  }

  const data = (await res.json()) as CashfreeOrderResponse;
  if (!data.order_id || !data.payment_session_id) {
    throw new Error("Cashfree did not return a valid order_id or payment_session_id.");
  }

  return data;
}

export async function fetchCashfreeOrder(orderId: string): Promise<CashfreeOrderResponse> {
  const baseUrl = getCashfreeBaseUrl();
  const headers = getCashfreeHeaders();

  const res = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Cashfree order lookup failed (${res.status}): ${errText || res.statusText}`
    );
  }

  return (await res.json()) as CashfreeOrderResponse;
}

export async function fetchCashfreeOrderPayments(
  orderId: string
): Promise<CashfreePaymentEntity[]> {
  const baseUrl = getCashfreeBaseUrl();
  const headers = getCashfreeHeaders();

  const res = await fetch(
    `${baseUrl}/orders/${encodeURIComponent(orderId)}/payments`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Cashfree payment lookup failed (${res.status}): ${errText || res.statusText}`
    );
  }

  const data = (await res.json()) as unknown;
  return Array.isArray(data) ? (data as CashfreePaymentEntity[]) : [];
}
