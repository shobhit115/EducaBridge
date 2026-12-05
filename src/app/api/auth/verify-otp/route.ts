import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb } from "@/lib/mongodb";
import { getBetterAuthSecret } from "@/lib/env";
import { getAuth } from "@/lib/auth";
import type { EmailOtpDocument } from "@/models/emailOtp";
import { recordAuditLog } from "@/services/audit.service";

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
    const phone = String(body.phone || "").trim();
    const preferredLanguage = String(body.preferredLanguage || "French").trim();
    const password = String(body.password || "");
    const otp = String(body.otp || "").trim();

    if (!email) {
      return NextResponse.json(
        { error: "Email address is missing. Please go back and try again." },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Please enter a valid 6-digit verification code." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const otpsCollection = db.collection<EmailOtpDocument>("emailOtps");

    // 1. Fetch stored OTP record
    const record = await otpsCollection.findOne({ email });

    if (!record) {
      return NextResponse.json(
        { error: "No active verification request found. Please request a new code." },
        { status: 400 }
      );
    }

    // 2. Check expiration and attempt limit
    if (record.expiresAt.getTime() < Date.now()) {
      await otpsCollection.deleteOne({ email });
      return NextResponse.json(
        { error: "This verification code has expired. Please request a new one." },
        { status: 400 }
      );
    }

    if (record.attempts >= 5) {
      await otpsCollection.deleteOne({ email });
      return NextResponse.json(
        { error: "Too many incorrect attempts. Please request a new verification code." },
        { status: 429 }
      );
    }

    // 3. Constant-time hash comparison
    const expectedBuffer = Buffer.from(record.otpHash, "hex");
    const providedBuffer = Buffer.from(hashOtp(email, otp), "hex");
    const isValid =
      expectedBuffer.length === providedBuffer.length &&
      crypto.timingSafeEqual(expectedBuffer, providedBuffer);

    if (!isValid) {
      await otpsCollection.updateOne({ email }, { $inc: { attempts: 1 }, $set: { updatedAt: new Date() } });
      return NextResponse.json(
        { error: "Incorrect verification code. Please try again." },
        { status: 400 }
      );
    }

    // 4. Create Better Auth user (role defaults to 'student' and cannot be overridden)
    const auth = await getAuth();
    const signUpResult = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name: fullName,
        phone,
        preferredLanguage,
      },
    });

    if (!signUpResult?.user) {
      return NextResponse.json(
        { error: "Failed to create student account." },
        { status: 400 }
      );
    }

    // Mark emailVerified = true in Better Auth `user` collection since OTP was verified
    await db.collection("user").updateOne(
      { email },
      { $set: { emailVerified: true, updatedAt: new Date() } }
    );

    // 5. Consume OTP only after user creation succeeds
    await otpsCollection.deleteOne({ email });

    await recordAuditLog({
      actorEmail: email,
      actorRole: "student",
      action: "student.registered",
      targetCollection: "users",
      targetId: signUpResult.user.id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("verify-otp error:", err);
    const message = err instanceof Error ? err.message : "Account verification failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
