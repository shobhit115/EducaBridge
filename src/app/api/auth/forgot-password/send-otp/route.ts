import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb } from "@/lib/mongodb";
import { getBetterAuthSecret } from "@/lib/env";
import { sendPasswordResetOtpEmail } from "@/lib/email/mailer";
import type { EmailOtpDocument } from "@/models/emailOtp";
import type { UserDocument } from "@/models/user";

export const dynamic = "force-dynamic";

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email}:reset_password:${otp}:${getBetterAuthSecret()}`)
    .digest("hex");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const db = await getDb();

    const [existingAuthUser, existingAppUser] = await Promise.all([
      db.collection("user").findOne({ email }),
      db.collection<UserDocument>("users").findOne({ email }),
    ]);

    if (!existingAuthUser && !existingAppUser) {
      return NextResponse.json(
        { error: "No account found with this email address." },
        { status: 404 }
      );
    }

    // Enforce 30-second cooldown
    const existingOtp = await db
      .collection<EmailOtpDocument>("emailOtps")
      .findOne({ email });

    if (existingOtp && existingOtp.purpose === "reset_password") {
      const elapsedSeconds =
        (Date.now() - existingOtp.createdAt.getTime()) / 1000;
      if (elapsedSeconds < 30) {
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

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(email, otp);
    const now = new Date();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const displayName =
      existingAppUser?.fullName ||
      String(existingAuthUser?.name || "") ||
      "User";

    await db.collection<EmailOtpDocument>("emailOtps").updateOne(
      { email },
      {
        $set: {
          email,
          purpose: "reset_password",
          otpHash,
          fullName: displayName,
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

    await sendPasswordResetOtpEmail(email, displayName, otp);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("forgot-password send-otp error:", err);
    return NextResponse.json(
      { error: "Failed to send password reset code. Please try again." },
      { status: 500 }
    );
  }
}
