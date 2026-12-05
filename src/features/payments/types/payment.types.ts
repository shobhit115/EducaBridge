import type { PaymentGateway, PaymentStatus } from "@/models/payment";

export type { PaymentGateway, PaymentStatus };

export interface CheckoutOrderDTO {
  paymentId: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  batchName: string;
  amount: number;
  currency: "INR";
  gateway: PaymentGateway;
  gatewayOrderId?: string;
  razorpayKeyId?: string;
  razorpayConfigured: boolean;
  configurationMessage?: string;
}
