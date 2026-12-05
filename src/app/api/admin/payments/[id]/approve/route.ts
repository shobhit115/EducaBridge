import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { approveManualPayment } from "@/features/payments/services/payment.service";
import { recordAuditLog } from "@/services/audit.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const result = await approveManualPayment({
      paymentId: id,
      adminId: admin.userId && ObjectId.isValid(admin.userId) ? new ObjectId(admin.userId) : null,
    });

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.approve_manual_payment",
      targetCollection: "payments",
      targetId: id,
      metadata: { enrollmentId: result.enrollmentId },
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error("admin/payments/[id]/approve POST error:", err);
    const message = err instanceof Error ? err.message : "Failed to approve payment.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
