import type { ObjectId } from "mongodb";

export type PaymentGateway = "razorpay" | "manual_upi" | "bank_transfer";
export type PaymentStatus =
  | "created"
  | "pending"
  | "authorized"
  | "captured"
  | "failed"
  | "refunded"
  | "pending_manual_approval";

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
  manualReferenceId?: string;
  approvedByAdminId?: ObjectId | null;
  webhookEventId?: string;
  verifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
