import type {
  PaymentEnvironment,
  PaymentGateway,
  PaymentStatus,
} from "@/models/payment";

export type { PaymentEnvironment, PaymentGateway, PaymentStatus };

export interface CheckoutOrderDTO {
  paymentId?: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  batchName: string;
  amount: number;
  currency: "INR";
  gateway: PaymentGateway;
  environment: PaymentEnvironment;
  gatewayOrderId?: string;
  paymentSessionId?: string;
  cashfreeConfigured: boolean;
  configurationMessage?: string;
}

export interface PaymentVerificationResult {
  status: PaymentStatus;
  gatewayPaymentStatus: string;
  alreadyProcessed: boolean;
  enrollmentId?: string;
  gatewayOrderId: string;
  gatewayPaymentId?: string;
  message?: string;
}
