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
    .update(`${email}:signup:${otp}:${getBetterAuthSecret()}`)
    .digest("hex");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const db = await getDb();

    // 1. Check if account already exists
    const [existingAppUser, existingAuthUser] = await Promise.all([
      db.collection<UserDocument>("users").findOne({ email }),
      db.collection("user").findOne({ email }),
    ]);

    if (existingAppUser || existingAuthUser) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please sign in instead.",
          code: "ACCOUNT_EXISTS",
        },
        { status: 409 }
      );
    }

    // 2. Enforce a 30-second cooldown between OTP requests
    const existingOtp = await db
      .collection<EmailOtpDocument>("emailOtps")
      .findOne({ email });

    if (existingOtp) {
      const elapsedSeconds =
        (Date.now() - existingOtp.createdAt.getTime()) / 1000;
      if (elapsedSeconds < 30 && existingOtp.purpose === "signup") {
        return NextResponse.json(
          {
            error: `Please wait ${Math.ceil(
              30 - elapsedSeconds
            )}s before requesting a new code.`,
          },
          { status: 429 }
        );
      }
    }

    // 3. Generate cryptographically secure 6-digit OTP and store hash
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(email, otp);
    const now = new Date();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.collection<EmailOtpDocument>("emailOtps").updateOne(
      { email },
      {
        $set: {
          email,
          purpose: "signup",
          otpHash,
          fullName: fullName || undefined,
          verified: false,
          expiresAt,
          attempts: 0,
          createdAt: now,
          updatedAt: now,
        },
        $unset: {
          verificationTokenHash: "",
          verifiedAt: "",
        },
      },
      { upsert: true }
    );

    await sendVerificationOtpEmail(email, fullName || "Student", otp);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("send-otp error:", err);
    return NextResponse.json(
      {
        error:
          "Failed to send verification email. Please check your email address.",
      },
      { status: 500 }
    );
  }
}
