import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb } from "@/lib/mongodb";
import { getBetterAuthSecret } from "@/lib/env";
import { getAuth } from "@/lib/auth";
import type { EmailOtpDocument } from "@/models/emailOtp";
import type { UserDocument } from "@/models/user";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

function hashToken(email: string, token: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email}:signup-token:${token}:${getBetterAuthSecret()}`)
    .digest("hex");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");
    const verificationToken = String(body.verificationToken || "").trim();

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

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

    if (!verificationToken) {
      return NextResponse.json(
        { error: "Please verify your email address before creating your account." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const otpsCollection = db.collection<EmailOtpDocument>("emailOtps");

    // 1. Validate pre-verified email token
    const record = await otpsCollection.findOne({
      email,
      purpose: "signup",
      verified: true,
    });

    if (!record || !record.verificationTokenHash) {
      return NextResponse.json(
        { error: "Please verify your email address before creating your account." },
        { status: 400 }
      );
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await otpsCollection.deleteOne({ email });
      return NextResponse.json(
        { error: "Your email verification expired. Please verify your email again." },
        { status: 400 }
      );
    }

    const expectedBuf = Buffer.from(record.verificationTokenHash, "hex");
    const providedBuf = Buffer.from(hashToken(email, verificationToken), "hex");
    const isValidToken =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!isValidToken) {
      return NextResponse.json(
        { error: "Invalid email verification token. Please verify your email again." },
        { status: 400 }
      );
    }

    // 2. Ensure account still does not exist
    const [existingAppUser, existingAuthUser] = await Promise.all([
      db.collection<UserDocument>("users").findOne({ email }),
      db.collection("user").findOne({ email }),
    ]);

    if (existingAppUser || existingAuthUser) {
      await otpsCollection.deleteOne({ email });
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please sign in instead.",
        },
        { status: 409 }
      );
    }

    // 3. Create Better Auth user (role defaults to 'student')
    const auth = await getAuth();
    const signUpResult = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name: fullName,
        phone,
        preferredLanguage: "French",
      },
    });

    if (!signUpResult?.user) {
      return NextResponse.json(
        { error: "Failed to create student account." },
        { status: 400 }
      );
    }

    await db
      .collection("user")
      .updateOne(
        { email },
        { $set: { emailVerified: true, updatedAt: new Date() } }
      );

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
    const message =
      err instanceof Error
        ? err.message
        : "Account creation failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
