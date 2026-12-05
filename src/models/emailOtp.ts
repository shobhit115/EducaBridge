import type { ObjectId } from "mongodb";

export interface EmailOtpDocument {
  _id?: ObjectId;
  email: string;
  otpHash: string;
  fullName?: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}
