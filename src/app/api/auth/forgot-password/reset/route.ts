import { NextResponse } from "next/server";
import crypto from "crypto";
import { hashPassword } from "better-auth/crypto";
import { getDb } from "@/lib/mongodb";
import { getBetterAuthSecret } from "@/lib/env";
import type { EmailOtpDocument } from "@/models/emailOtp";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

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
    const resetToken = String(body.resetToken || "").trim();
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "Passwords do not match." },
        { status: 400 }
      );
    }

    if (!resetToken) {
      return NextResponse.json(
        { error: "Missing reset verification token. Please verify your email again." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const otpsCollection = db.collection<EmailOtpDocument>("emailOtps");

    const record = await otpsCollection.findOne({
      email,
      purpose: "reset_password",
      verified: true,
    });

    if (!record || !record.verificationTokenHash) {
      return NextResponse.json(
        { error: "Reset session is invalid. Please start again." },
        { status: 400 }
      );
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await otpsCollection.deleteOne({ email });
      return NextResponse.json(
        { error: "Your reset session has expired. Please start again." },
        { status: 400 }
      );
    }

    const expectedBuf = Buffer.from(record.verificationTokenHash, "hex");
    const providedBuf = Buffer.from(hashToken(email, resetToken), "hex");
    const isValidToken =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!isValidToken) {
      return NextResponse.json(
        { error: "Invalid reset token. Please request a new code." },
        { status: 400 }
      );
    }

    const authUser = await db.collection("user").findOne({ email });
    if (!authUser) {
      await otpsCollection.deleteOne({ email });
      return NextResponse.json(
        { error: "No account found with this email address." },
        { status: 404 }
      );
    }

    const hashedPassword = await hashPassword(password);
    const now = new Date();
    const userIdStr = authUser._id.toHexString();

    const existingAccount = await db.collection("account").findOne({
      providerId: "credential",
      $or: [{ userId: authUser._id }, { userId: userIdStr }],
    });

    if (existingAccount) {
      await db.collection("account").updateOne(
        { _id: existingAccount._id },
        { $set: { password: hashedPassword, updatedAt: now } }
      );
    } else {
      await db.collection("account").insertOne({
        accountId: userIdStr,
        providerId: "credential",
        userId: authUser._id,
        password: hashedPassword,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Revoke existing sessions for security
    await db.collection("session").deleteMany({
      $or: [{ userId: authUser._id }, { userId: userIdStr }],
    });

    // Consume reset OTP record
    await otpsCollection.deleteOne({ email });

    await recordAuditLog({
      actorEmail: email,
      actorRole: authUser.role === "teacher" ? "teacher" : authUser.role === "admin" ? "admin" : "student",
      action: "password.reset",
      targetCollection: "user",
      targetId: userIdStr,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("forgot-password reset error:", err);
    return NextResponse.json(
      { error: "Unable to reset password. Please try again." },
      { status: 500 }
    );
  }
}
