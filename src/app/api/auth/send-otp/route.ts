import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb } from "@/lib/mongodb";
import { getBetterAuthSecret } from "@/lib/env";
import { sendVerificationOtpEmail } from "@/lib/email/mailer";
import type { EmailOtpDocument } from "@/models/emailOtp";
import type { UserDocument } from "@/models/user";

export const dynamic = "force-dynamic";

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email}:${otp}:${getBetterAuthSecret()}`)
    .digest("hex");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const db = await getDb();

    // 1. Check if email is already registered in users or Better Auth user collection
    const [existingAppUser, existingAuthUser] = await Promise.all([
      db.collection<UserDocument>("users").findOne({ email }),
      db.collection("user").findOne({ email }),
    ]);

    if (existingAppUser || existingAuthUser) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    // 2. Enforce a 30-second cooldown between OTP requests
    const existingOtp = await db.collection<EmailOtpDocument>("emailOtps").findOne({ email });

    if (existingOtp) {
      const elapsedSeconds = (Date.now() - existingOtp.createdAt.getTime()) / 1000;
      if (elapsedSeconds < 30) {
        return NextResponse.json(
          { error: `Please wait ${Math.ceil(30 - elapsedSeconds)}s before requesting a new code.` },
          { status: 429 }
        );
      }
    }

    // 3. Generate cryptographically secure 6-digit OTP and store SHA-256 hash
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(email, otp);
    const now = new Date();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.collection<EmailOtpDocument>("emailOtps").updateOne(
      { email },
      {
        $set: {
          email,
          otpHash,
          fullName,
          expiresAt,
          attempts: 0,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true }
    );

    // 4. Send email via modular mailer (Resend or Nodemailer SMTP)
    await sendVerificationOtpEmail(email, fullName, otp);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("send-otp error:", err);
    return NextResponse.json(
      { error: "Failed to send verification email. Please check your email address." },
      { status: 500 }
    );
  }
}
