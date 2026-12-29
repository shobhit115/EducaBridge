import type { ObjectId } from "mongodb";

export type PaymentGateway = "cashfree";
export type PaymentEnvironment = "sandbox" | "production";
export type PaymentStatus =
  | "created"
  | "pending"
  | "authorized"
  | "captured"
  | "failed"
  | "cancelled"
  | "refunded";

export interface PaymentDocument {
  _id?: ObjectId;
  studentId: ObjectId;
  courseId: ObjectId;
  batchId: ObjectId;
  amount: number;
  currency: "INR";
  gateway: PaymentGateway;
  gatewayEnvironment?: PaymentEnvironment;
  /** Cashfree merchant order_id */
  gatewayOrderId?: string;
  /** Cashfree internal cf_order_id */
  cfOrderId?: string;
  /** Cashfree payment_session_id for Hosted Checkout */
  paymentSessionId?: string;
  /** Cashfree cf_payment_id */
  gatewayPaymentId?: string;
  /** Raw Cashfree payment status (SUCCESS, FAILED, PENDING, USER_DROPPED, CANCELLED) */
  gatewayPaymentStatus?: string;
  gatewaySignature?: string;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  paymentMessage?: string;
  bankReference?: string;
  webhookEventId?: string;
  webhookEventType?: string;
  /** Processed webhook idempotency keys to guarantee idempotent processing */
  processedWebhookKeys?: string[];
  verifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
