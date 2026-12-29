import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import {
  getCashfreeApiVersion,
  getCashfreeEnvironment,
  isCashfreeConfigured,
} from "@/features/payments/services/payment.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let dbConnected = false;
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );

  // Never expose secret credentials — return safe configuration status only
  return NextResponse.json({
    general: {
      academyName: "EducaBridge Academy",
      contactEmail: process.env.ADMIN_EMAIL?.trim() || "admissions@educabridgeacademy.com",
      timezone: "IST (UTC+5:30)",
      currency: "INR",
    },
    academy: {
      defaultBatchCapacity: 15,
      defaultClassDurationMinutes: 60,
      requirePaymentVerificationBeforeAccess: true,
    },
    payments: {
      gateway: "Cashfree",
      environment: getCashfreeEnvironment(),
      apiVersion: getCashfreeApiVersion(),
      cashfreeConfigured: isCashfreeConfigured(),
      webhookConfigured: isCashfreeConfigured(),
      supportedMethods: ["Cashfree Hosted Checkout (UPI, Cards, NetBanking, Wallets)"],
    },
    email: {
      provider: resendConfigured ? "Resend" : smtpConfigured ? "Nodemailer SMTP" : "Not Configured",
      configured: resendConfigured || smtpConfigured,
      senderAddress:
        process.env.EMAIL_FROM?.trim() ||
        process.env.SMTP_FROM?.trim() ||
        "Not set",
    },
    security: {
      adminEmail: admin.email,
      authProvider: "Better Auth + Admin 2FA",
      databaseStatus: dbConnected ? "Connected" : "Disconnected",
      databaseName: process.env.MONGODB_DB?.trim() || "educabridge",
    },
  });
}
