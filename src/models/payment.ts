import type { ObjectId } from "mongodb";

export type PaymentGateway = "razorpay";
export type PaymentStatus =
  | "created"
  | "pending"
  | "authorized"
  | "captured"
  | "failed"
  | "refunded";

export interface PaymentDocument {
  _id?: ObjectId;
  studentId: ObjectId;
  courseId: ObjectId;
  batchId: ObjectId;
  amount: number;
  currency: "INR";
  gateway: PaymentGateway;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  gatewaySignature?: string;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  webhookEventId?: string;
  verifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
