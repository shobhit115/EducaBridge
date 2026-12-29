import type { ObjectId } from "mongodb";

export type EmailOtpPurpose = "signup" | "reset_password";

export interface EmailOtpDocument {
  _id?: ObjectId;
  email: string;
  purpose?: EmailOtpPurpose;
  otpHash: string;
  fullName?: string;
  verified?: boolean;
  verificationTokenHash?: string;
  verifiedAt?: Date;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}
