import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb } from "@/lib/mongodb";
import { getBetterAuthSecret } from "@/lib/env";
import type { EmailOtpDocument } from "@/models/emailOtp";

export const dynamic = "force-dynamic";

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email}:reset_password:${otp}:${getBetterAuthSecret()}`)
    .digest("hex");
}

function hashToken(email: string, token: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email}:reset-token:${token}:${getBetterAuthSecret()}`)
    .digest("hex");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Please enter a valid 6-digit reset code." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const otpsCollection = db.collection<EmailOtpDocument>("emailOtps");

    const record = await otpsCollection.findOne({
      email,
      purpose: "reset_password",
    });

    if (!record) {
      return NextResponse.json(
        { error: "No active reset request found. Please request a new code." },
        { status: 400 }
      );
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await otpsCollection.deleteOne({ email });
      return NextResponse.json(
        { error: "This reset code has expired. Please request a new one." },
        { status: 400 }
      );
    }

    if (record.attempts >= 5) {
      await otpsCollection.deleteOne({ email });
      return NextResponse.json(
        { error: "Too many incorrect attempts. Please request a new code." },
        { status: 429 }
      );
    }

    const expectedBuffer = Buffer.from(record.otpHash, "hex");
    const providedBuffer = Buffer.from(hashOtp(email, otp), "hex");
    const isValid =
      expectedBuffer.length === providedBuffer.length &&
      crypto.timingSafeEqual(expectedBuffer, providedBuffer);

    if (!isValid) {
      await otpsCollection.updateOne(
        { email },
        { $inc: { attempts: 1 }, $set: { updatedAt: new Date() } }
      );
      return NextResponse.json(
        { error: "Incorrect reset code. Please try again." },
        { status: 400 }
      );
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenHash = hashToken(email, resetToken);
    const now = new Date();

    await otpsCollection.updateOne(
      { email },
      {
        $set: {
          verified: true,
          verificationTokenHash,
          verifiedAt: now,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          updatedAt: now,
        },
      }
    );

    return NextResponse.json({ success: true, resetToken });
  } catch (err) {
    console.error("forgot-password verify-otp error:", err);
    return NextResponse.json(
      { error: "Failed to verify code. Please try again." },
      { status: 500 }
    );
  }
}
