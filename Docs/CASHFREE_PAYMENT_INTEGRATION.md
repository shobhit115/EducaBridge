# Cashfree Payment Gateway Integration

EducaBridge Academy uses **Cashfree Payment Gateway** (API version `2025-01-01`) with **Hosted Checkout** via `@cashfreepayments/cashfree-js`.

Development defaults to **Sandbox** mode. Switching to **Production** requires environment configuration changes only—no code changes.

---

## 1. Architecture & Payment Flow

1. Student selects a course & open batch and opens `/student/checkout?courseId=...&batchId=...`.
2. Frontend calls `POST /api/payments/create-order` with `{ courseId, batchId, gateway: "cashfree" }`.
3. Backend validates:
   - Authenticated student session
   - Published course & open batch belonging to the course
   - Available seat capacity and no duplicate active enrolment or captured payment
   - Authoritative server-side fee calculation (`(batch.price ?? course.basePrice) + (course.registrationFee ?? 0)`)
   - Valid 10-digit customer phone number
4. Backend creates a unique Cashfree order (`eb_<batch>_<timestamp>_<rand>`) via `POST /pg/orders` and saves the record in MongoDB `payments` collection (`gatewayOrderId`, `cfOrderId`, `paymentSessionId`, `gatewayEnvironment`, `paymentStatus: "created"`).
5. Frontend initializes `@cashfreepayments/cashfree-js` with the returned `environment` (`sandbox` or `production`) and redirects to Cashfree Hosted Checkout (`redirectTarget: "_self"`).
6. After payment completion/failure/drop, Cashfree redirects the student back to:
   `/student/checkout?courseId=...&batchId=...&order_id=<order_id>`.
7. Frontend calls `POST /api/payments/verify` with `{ order_id }`. The backend **never trusts redirect params**—it calls Cashfree's server-to-server `GET /pg/orders/{order_id}` and `GET /pg/orders/{order_id}/payments`, verifies amount and currency match the database record, updates `payments`, and activates the student's enrolment **only on verified `SUCCESS`**.
8. Independently, Cashfree calls `POST /api/payments/webhook` with `x-webhook-signature`, `x-webhook-timestamp`, and `x-idempotency-key`. The backend verifies the HMAC-SHA256 Base64 signature over `${timestamp}${rawBody}` (with replay-window protection), deduplicates via `processedWebhookKeys`, never downgrades already-captured payments, and activates enrolment atomically on verified `PAYMENT_SUCCESS_WEBHOOK`.

### Key Files
- `src/lib/cashfree/index.ts` — Environment selection, API client (`createCashfreeOrder`, `fetchCashfreeOrder`, `fetchCashfreeOrderPayments`), order ID & phone helpers, and constant-time HMAC-SHA256 webhook signature verification.
- `src/lib/cashfree/processor.ts` — Pure status mapping, payment attempt selection, and idempotent webhook decision logic.
- `src/models/payment.ts` — `PaymentDocument` schema extending the existing `payments` collection.
- `src/features/payments/services/payment.service.ts` — Checkout order creation, server-to-server verification, and webhook handler orchestration.
- `src/app/api/payments/create-order/route.ts` — `POST` order creation.
- `src/app/api/payments/verify/route.ts` — `POST` & `GET` server-side verification.
- `src/app/api/payments/webhook/route.ts` — `POST` raw-body webhook receiver.
- `src/app/student/checkout/page.tsx` — Cashfree Hosted Checkout redirect & post-return verification UI.
- `tests/cashfree.test.mjs` — Automated unit tests (mocked fetch & webhook payloads).

---

## 2. Environment Variables

Add these to `.env.local` for local development (never commit real secrets):

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000

CASHFREE_ENVIRONMENT=sandbox
CASHFREE_CLIENT_ID=your_sandbox_client_id
CASHFREE_CLIENT_SECRET=your_sandbox_client_secret
CASHFREE_API_VERSION=2025-01-01
```

Safety defaults:
- `CASHFREE_ENVIRONMENT` defaults to `sandbox` unless explicitly set to `production`.
- `CASHFREE_CLIENT_ID` and `CASHFREE_CLIENT_SECRET` are strictly server-side and never sent to the browser.
- `CASHFREE_API_VERSION` defaults to `2025-01-01`.
- `order_meta.notify_url` is only sent when `NEXT_PUBLIC_APP_URL` starts with `https://` (Cashfree requires public HTTPS webhook URLs).

---

## 3. Sandbox Setup & Testing

1. Create a Cashfree Sandbox developer account at https://merchant.cashfree.com and switch to **Test Mode**.
2. Go to **Developers → API Keys** and generate your Sandbox Client ID and Client Secret.
3. Paste them into `.env.local` as `CASHFREE_CLIENT_ID` and `CASHFREE_CLIENT_SECRET` with `CASHFREE_ENVIRONMENT=sandbox`.
4. Run automated unit tests (no credentials needed):
   ```bash
   node --test tests/cashfree.test.mjs
   ```
5. Start the dev server (`npm run dev`), sign in as a student (with a valid 10-digit phone number), pick a published course & open batch, and proceed to `/student/checkout`.
6. Complete simulated UPI/Card/NetBanking payments in Cashfree's Sandbox Hosted Checkout:
   - Test **Success** → verifies server-side, marks payment `captured`, activates enrolment, redirects to `/student/my-courses/<enrollmentId>`.
   - Test **Pending** → shows pending status screen with **Check Status Again** button; enrolment stays inactive.
   - Test **Failure** / **User Dropped** → marks payment `failed` / `cancelled`, shows **Retry Payment** button; enrolment stays inactive.

---

## 4. Webhook Configuration

1. For **local webhook testing**, expose port `3000` over HTTPS (e.g., Cloudflare Tunnel or ngrok) and set `NEXT_PUBLIC_APP_URL` to that HTTPS URL.
2. In the Cashfree Merchant Dashboard (**Developers → Webhooks**), register:
   ```
   https://<your-domain>/api/payments/webhook
   ```
3. Enable events:
   - `PAYMENT_SUCCESS_WEBHOOK`
   - `PAYMENT_FAILED_WEBHOOK`
   - `PAYMENT_USER_DROPPED_WEBHOOK`
   - `REFUND_STATUS_WEBHOOK` (optional, marks payment `refunded` on `SUCCESS`)
4. Select webhook version **`2025-01-01`**.

Signature verification uses Cashfree's official formula:
`Base64(HMAC-SHA256(x-webhook-timestamp + rawBody, CASHFREE_CLIENT_SECRET))`
checked with `crypto.timingSafeEqual` and a 5-minute timestamp replay window.

---

## 5. Switching to Production (Config Changes Only)

When your live Cashfree merchant account is approved:

1. Generate **Production** API Keys in Cashfree Dashboard.
2. Configure production environment variables in your host:
   ```env
   CASHFREE_ENVIRONMENT=production
   CASHFREE_CLIENT_ID=<live_client_id>
   CASHFREE_CLIENT_SECRET=<live_client_secret>
   CASHFREE_API_VERSION=2025-01-01
   NEXT_PUBLIC_APP_URL=https://<your-production-domain>
   ```
3. Register `https://<your-production-domain>/api/payments/webhook` in Cashfree **Production** Webhooks (`2025-01-01`).
4. Redeploy—no code changes required.
5. Verify **Admin → Settings → Payment Settings** displays `Cashfree Ready (production)`.

---

## 6. Remaining Steps Requiring Your Cashfree Merchant Account

- Create the Cashfree developer/merchant account and obtain Sandbox API keys for end-to-end live sandbox testing.
- Test a real Sandbox payment redirect & HTTPS webhook delivery against your tunnel/staging URL.
- Complete KYC and generate Production API keys before enabling `CASHFREE_ENVIRONMENT=production`.
- Remove legacy `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` entries from `.env.local` once replaced with `CASHFREE_*`.
