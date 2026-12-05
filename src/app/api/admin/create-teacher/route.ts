import { NextResponse } from "next/server";
import crypto from "crypto";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { sendTeacherCredentialsEmail } from "@/lib/email/mailer";
import { upsertUserProfile } from "@/services/user.service";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

function generatePassword(length = 12): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!";
  return Array.from(crypto.randomBytes(length))
    .map((b) => chars[b % chars.length])
    .join("");
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { fullName, email, phone, language } = await request.json();
    if (!fullName || !email) {
      return NextResponse.json({ error: "Full name and email are required." }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const trimmedName = String(fullName).trim();
    const preferredLanguage = String(language || "French").trim();
    const trimmedPhone = phone ? String(phone).trim() : "";
    const password = generatePassword();

    // 1. Create Better Auth user
    const auth = await getAuth();
    const signUpResult = await auth.api.signUpEmail({
      body: {
        email: normalizedEmail,
        password,
        name: trimmedName,
        phone: trimmedPhone,
        preferredLanguage,
      },
    });

    if (!signUpResult?.user) {
      return NextResponse.json({ error: "Failed to create teacher account." }, { status: 400 });
    }

    // 2. Promote role to 'teacher' in Better Auth `user` collection and `users` collection
    const db = await getDb();
    const authUserFilter = ObjectId.isValid(signUpResult.user.id)
      ? { _id: new ObjectId(signUpResult.user.id) }
      : { email: normalizedEmail };

    await db.collection("user").updateOne(authUserFilter, {
      $set: { role: "teacher", emailVerified: true, updatedAt: new Date() },
    });

    const teacherDoc = await upsertUserProfile({
      authUserId: signUpResult.user.id,
      fullName: trimmedName,
      email: normalizedEmail,
      phone: trimmedPhone,
      preferredLanguage,
      role: "teacher",
    });

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.create_teacher",
      targetCollection: "users",
      targetId: teacherDoc._id?.toHexString(),
      metadata: { teacherEmail: normalizedEmail, preferredLanguage },
    });

    // 3. Email credentials to the teacher
    try {
      await sendTeacherCredentialsEmail(normalizedEmail, trimmedName, password);
    } catch (mailErr) {
      console.error("Failed to send teacher credentials email:", mailErr);
    }

    return NextResponse.json({
      success: true,
      teacher: {
        id: teacherDoc._id?.toHexString() ?? signUpResult.user.id,
        email: normalizedEmail,
        fullName: trimmedName,
      },
    });
  } catch (err) {
    console.error("create-teacher error:", err);
    const message = err instanceof Error ? err.message : "Internal server error.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
