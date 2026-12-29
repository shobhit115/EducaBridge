import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { PaymentDocument } from "@/models/payment";
import type { UserDocument } from "@/models/user";
import type { CourseDocument } from "@/models/course";
import type { BatchDocument } from "@/models/batch";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status") || "All";
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    const db = await getDb();
    const payments = await db
      .collection<PaymentDocument>("payments")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    const studentIds = payments.map((p) => p.studentId);
    const courseIds = payments.map((p) => p.courseId);
    const batchIds = payments.map((p) => p.batchId);

    const [students, courses, batches] = await Promise.all([
      studentIds.length ? db.collection<UserDocument>("users").find({ _id: { $in: studentIds } }).toArray() : [],
      courseIds.length ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray() : [],
      batchIds.length ? db.collection<BatchDocument>("batches").find({ _id: { $in: batchIds } }).toArray() : [],
    ]);

    const studentMap = new Map(students.map((s) => [s._id!.toHexString(), s]));
    const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));
    const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));

    let rows = payments.map((p) => {
      const s = studentMap.get(p.studentId.toHexString());
      const c = courseMap.get(p.courseId.toHexString());
      const b = batchMap.get(p.batchId.toHexString());
      return {
        id: p._id!.toHexString(),
        studentName: s?.fullName || "Student",
        studentEmail: s?.email || "",
        courseTitle: c?.title || "Course",
        batchName: b?.batchName || b?.batchCode || "Batch",
        amount: p.amount,
        currency: p.currency,
        gateway: p.gateway,
        gatewayEnvironment: p.gatewayEnvironment || "sandbox",
        gatewayOrderId: p.gatewayOrderId || "—",
        cfOrderId: p.cfOrderId || "—",
        paymentMethod: p.paymentMethod || p.gateway,
        gatewayTransactionId: p.gatewayPaymentId || p.gatewayOrderId || "—",
        paymentStatus: p.paymentStatus,
        createdAt: p.createdAt.toISOString(),
      };
    });

    const summary = {
      totalRevenue: rows
        .filter((r) => r.paymentStatus === "captured")
        .reduce((acc, r) => acc + r.amount, 0),
      successful: rows.filter((r) => r.paymentStatus === "captured").length,
      pending: rows.filter((r) =>
        ["created", "pending"].includes(r.paymentStatus)
      ).length,
      failed: rows.filter((r) => r.paymentStatus === "failed").length,
      cancelled: rows.filter((r) => r.paymentStatus === "cancelled").length,
      refunded: rows.filter((r) => r.paymentStatus === "refunded").length,
    };

    if (statusFilter !== "All") {
      rows = rows.filter((r) => r.paymentStatus === statusFilter);
    }
    if (search) {
      rows = rows.filter(
        (r) =>
          r.studentName.toLowerCase().includes(search) ||
          r.studentEmail.toLowerCase().includes(search) ||
          r.courseTitle.toLowerCase().includes(search) ||
          r.gatewayTransactionId.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ summary, payments: rows });
  } catch (err) {
    console.error("admin/payments GET error:", err);
    return NextResponse.json({ error: "Failed to load payments." }, { status: 500 });
  }
}
