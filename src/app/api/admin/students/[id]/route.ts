import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { UserDocument } from "@/models/user";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { PaymentDocument } from "@/models/payment";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid student ID." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const studentObjId = new ObjectId(id);
    const student = await db
      .collection<UserDocument>("users")
      .findOne({ _id: studentObjId, role: "student" });

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const [enrollments, payments] = await Promise.all([
      db.collection<EnrollmentDocument>("enrollments").find({ studentId: studentObjId }).sort({ enrolledAt: -1 }).toArray(),
      db.collection<PaymentDocument>("payments").find({ studentId: studentObjId }).sort({ createdAt: -1 }).toArray(),
    ]);

    const batchIds = enrollments.map((e) => e.batchId);
    const courseIds = [
      ...enrollments.map((e) => e.courseId).filter((x): x is ObjectId => Boolean(x)),
      ...payments.map((p) => p.courseId).filter((x): x is ObjectId => Boolean(x)),
    ];

    const [batches, courses] = await Promise.all([
      batchIds.length ? db.collection<BatchDocument>("batches").find({ _id: { $in: batchIds } }).toArray() : [],
      courseIds.length ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray() : [],
    ]);

    const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
    const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));

    return NextResponse.json({
      student: {
        id: student._id!.toHexString(),
        fullName: student.fullName,
        email: student.email,
        phone: student.phone ?? "",
        preferredLanguage: student.preferredLanguage,
        isActive: student.isActive !== false,
        createdAt: student.createdAt.toISOString(),
      },
      enrollments: enrollments.map((e) => {
        const b = batchMap.get(e.batchId.toHexString());
        const cId = e.courseId ?? b?.courseId;
        const c = cId ? courseMap.get(cId.toHexString()) : undefined;
        return {
          id: e._id!.toHexString(),
          courseTitle: c?.title || b?.language || "Course",
          batchName: b?.batchName || b?.batchCode || "Batch",
          status: e.enrollmentStatus || e.status || "active",
          enrolledAt: e.enrolledAt.toISOString(),
        };
      }),
      payments: payments.map((p) => ({
        id: p._id!.toHexString(),
        courseTitle: courseMap.get(p.courseId.toHexString())?.title || "Course",
        amount: p.amount,
        currency: p.currency,
        gateway: p.gateway,
        status: p.paymentStatus,
        createdAt: p.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("admin/students/[id] GET error:", err);
    return NextResponse.json({ error: "Failed to load student profile." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid student ID." }, { status: 400 });
  }

  const body = await request.json();
  const db = await getDb();
  const update: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof body.isActive === "boolean") update.isActive = body.isActive;

  await db
    .collection<UserDocument>("users")
    .updateOne({ _id: new ObjectId(id), role: "student" }, { $set: update });

  return NextResponse.json({ success: true });
}
