import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { EnrollmentDocument, EnrollmentStatus } from "@/models/enrollment";
import type { UserDocument } from "@/models/user";
import type { CourseDocument } from "@/models/course";
import type { BatchDocument } from "@/models/batch";
import type { PaymentDocument } from "@/models/payment";
import { recordAuditLog } from "@/services/audit.service";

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
    const allEnrollments = await db
      .collection<EnrollmentDocument>("enrollments")
      .find({})
      .sort({ enrolledAt: -1 })
      .toArray();

    const studentIds = allEnrollments.map((e) => e.studentId);
    const batchIds = allEnrollments.map((e) => e.batchId);
    const courseIds = allEnrollments
      .map((e) => e.courseId)
      .filter((id): id is ObjectId => Boolean(id));
    const paymentIds = allEnrollments
      .map((e) => e.paymentId)
      .filter((id): id is ObjectId => Boolean(id));

    const [students, batches, courses, payments] = await Promise.all([
      studentIds.length ? db.collection<UserDocument>("users").find({ _id: { $in: studentIds } }).toArray() : [],
      batchIds.length ? db.collection<BatchDocument>("batches").find({ _id: { $in: batchIds } }).toArray() : [],
      courseIds.length ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray() : [],
      paymentIds.length ? db.collection<PaymentDocument>("payments").find({ _id: { $in: paymentIds } }).toArray() : [],
    ]);

    const studentMap = new Map(students.map((s) => [s._id!.toHexString(), s]));
    const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
    const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));
    const paymentMap = new Map(payments.map((p) => [p._id!.toHexString(), p]));

    let rows = allEnrollments.map((e) => {
      const s = studentMap.get(e.studentId.toHexString());
      const b = batchMap.get(e.batchId.toHexString());
      const cId = e.courseId ?? b?.courseId;
      const c = cId ? courseMap.get(cId.toHexString()) : undefined;
      const p = e.paymentId ? paymentMap.get(e.paymentId.toHexString()) : undefined;
      const enrollmentStatus = (e.enrollmentStatus || e.status || "active") as EnrollmentStatus;

      return {
        id: e._id!.toHexString(),
        studentName: s?.fullName || "Student",
        studentEmail: s?.email || "",
        courseTitle: c?.title || b?.language || "Course",
        batchName: b?.batchName || b?.batchCode || b?.code || "Batch",
        paymentRef: p?.gatewayPaymentId || p?.gatewayOrderId || (e.paymentId ? e.paymentId.toHexString().slice(-8) : "Manual"),
        paymentStatus: p?.paymentStatus || (e.paymentId ? "captured" : "admin_assigned"),
        enrollmentStatus,
        enrolledAt: e.enrolledAt.toISOString(),
      };
    });

    const summary = {
      total: rows.length,
      active: rows.filter((r) => r.enrollmentStatus === "active").length,
      pending: rows.filter((r) => r.enrollmentStatus === "pending").length,
      completed: rows.filter((r) => r.enrollmentStatus === "completed").length,
    };

    if (statusFilter !== "All") {
      rows = rows.filter((r) => r.enrollmentStatus === statusFilter);
    }
    if (search) {
      rows = rows.filter(
        (r) =>
          r.studentName.toLowerCase().includes(search) ||
          r.studentEmail.toLowerCase().includes(search) ||
          r.courseTitle.toLowerCase().includes(search) ||
          r.batchName.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ summary, enrollments: rows });
  } catch (err) {
    console.error("admin/enrollments GET error:", err);
    return NextResponse.json({ error: "Failed to load enrollments." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { enrollmentId, enrollmentStatus } = await request.json();
    if (!ObjectId.isValid(enrollmentId)) {
      return NextResponse.json({ error: "Invalid enrollmentId." }, { status: 400 });
    }
    if (!["active", "completed", "cancelled", "suspended"].includes(enrollmentStatus)) {
      return NextResponse.json({ error: "Invalid enrollmentStatus." }, { status: 400 });
    }

    const db = await getDb();
    const existing = await db
      .collection<EnrollmentDocument>("enrollments")
      .findOne({ _id: new ObjectId(enrollmentId) });

    if (!existing) {
      return NextResponse.json({ error: "Enrollment not found." }, { status: 404 });
    }

    // Security rule: never activate a pending paid enrollment without a captured payment
    if (
      (existing.enrollmentStatus === "pending" || existing.status === "pending") &&
      enrollmentStatus === "active"
    ) {
      const payment = existing.paymentId
        ? await db.collection<PaymentDocument>("payments").findOne({ _id: existing.paymentId })
        : null;
      if (!payment || payment.paymentStatus !== "captured") {
        return NextResponse.json(
          { error: "Cannot activate a pending enrolment without a verified/captured payment." },
          { status: 400 }
        );
      }
    }

    await db.collection<EnrollmentDocument>("enrollments").updateOne(
      { _id: existing._id },
      { $set: { enrollmentStatus, status: enrollmentStatus, updatedAt: new Date() } }
    );

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: `admin.enrollment_status_${enrollmentStatus}`,
      targetCollection: "enrollments",
      targetId: enrollmentId,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("admin/enrollments PATCH error:", err);
    return NextResponse.json({ error: "Failed to update enrollment." }, { status: 500 });
  }
}
