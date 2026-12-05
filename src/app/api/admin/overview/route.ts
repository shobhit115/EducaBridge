import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { UserDocument } from "@/models/user";
import type { CourseDocument } from "@/models/course";
import type { BatchDocument } from "@/models/batch";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { PaymentDocument } from "@/models/payment";
import type { AuditLogDocument } from "@/models/auditLog";
import type { ClassSessionDocument } from "@/models/classSession";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();

    const [
      totalStudents,
      activeStudents,
      totalCourses,
      activeBatches,
      totalTeachers,
      pendingEnrollments,
      capturedPaymentsAgg,
      pendingPayments,
      recentLogs,
      recentEnrollmentsRaw,
      upcomingClassesRaw,
      allBatches,
      allCourses,
    ] = await Promise.all([
      db.collection<UserDocument>("users").countDocuments({ role: "student" }),
      db.collection<UserDocument>("users").countDocuments({ role: "student", isActive: { $ne: false } }),
      db.collection<CourseDocument>("courses").countDocuments({}),
      db.collection<BatchDocument>("batches").countDocuments({
        status: { $in: ["open", "ongoing", "upcoming"] },
      }),
      db.collection<UserDocument>("users").countDocuments({ role: "teacher" }),
      db.collection<EnrollmentDocument>("enrollments").countDocuments({
        $or: [{ enrollmentStatus: "pending" }, { status: "pending" }],
      }),
      db
        .collection<PaymentDocument>("payments")
        .aggregate<{ total: number }>([
          { $match: { paymentStatus: "captured" } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
        .toArray(),
      db.collection<PaymentDocument>("payments").countDocuments({
        paymentStatus: { $in: ["created", "pending"] },
      }),
      db
        .collection<AuditLogDocument>("auditLogs")
        .find({})
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray(),
      db
        .collection<EnrollmentDocument>("enrollments")
        .find({})
        .sort({ enrolledAt: -1 })
        .limit(6)
        .toArray(),
      db
        .collection<ClassSessionDocument>("classSessions")
        .find({ scheduledAt: { $gte: new Date() }, status: { $in: ["scheduled", "live"] } })
        .sort({ scheduledAt: 1 })
        .limit(5)
        .toArray(),
      db
        .collection<BatchDocument>("batches")
        .find({ status: { $in: ["open", "ongoing", "full"] } })
        .sort({ enrolledCount: -1 })
        .limit(6)
        .toArray(),
      db.collection<CourseDocument>("courses").find({}).toArray(),
    ]);

    const totalRevenue = capturedPaymentsAgg[0]?.total ?? 0;

    // Monthly enrollment & revenue trends (last 6 months from real records)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [enrollmentsByMonthRaw, revenueByMonthRaw, coursePopularityRaw] = await Promise.all([
      db
        .collection<EnrollmentDocument>("enrollments")
        .aggregate<{ _id: { y: number; m: number }; count: number }>([
          { $match: { enrolledAt: { $gte: sixMonthsAgo } } },
          {
            $group: {
              _id: { y: { $year: "$enrolledAt" }, m: { $month: "$enrolledAt" } },
              count: { $sum: 1 },
            },
          },
          { $sort: { "_id.y": 1, "_id.m": 1 } },
        ])
        .toArray(),
      db
        .collection<PaymentDocument>("payments")
        .aggregate<{ _id: { y: number; m: number }; total: number }>([
          { $match: { paymentStatus: "captured", createdAt: { $gte: sixMonthsAgo } } },
          {
            $group: {
              _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
              total: { $sum: "$amount" },
            },
          },
          { $sort: { "_id.y": 1, "_id.m": 1 } },
        ])
        .toArray(),
      db
        .collection<EnrollmentDocument>("enrollments")
        .aggregate<{ _id: ObjectId; count: number }>([
          { $match: { courseId: { $ne: null } } },
          { $group: { _id: "$courseId", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 },
        ])
        .toArray(),
    ]);

    const courseMap = new Map(allCourses.map((c) => [c._id!.toHexString(), c]));
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const enrollmentsByMonth = enrollmentsByMonthRaw.map((item) => ({
      label: `${monthNames[item._id.m - 1]} ${item._id.y}`,
      value: item.count,
    }));

    const revenueByMonth = revenueByMonthRaw.map((item) => ({
      label: `${monthNames[item._id.m - 1]} ${item._id.y}`,
      value: item.total,
    }));

    const coursePopularity = coursePopularityRaw.map((item) => ({
      label: courseMap.get(item._id.toHexString())?.title || "Course",
      value: item.count,
    }));

    const batchUtilization = allBatches.map((b) => ({
      label: b.batchCode || b.code || b.batchName,
      enrolled: b.enrolledCount ?? 0,
      capacity: b.capacity ?? 15,
    }));

    // Hydrate recent enrollments
    const studentIds = recentEnrollmentsRaw.map((e) => e.studentId);
    const batchIds = recentEnrollmentsRaw.map((e) => e.batchId);
    const paymentIds = recentEnrollmentsRaw
      .map((e) => e.paymentId)
      .filter((id): id is ObjectId => Boolean(id));

    const [students, batchesForRecent, paymentsForRecent] = await Promise.all([
      studentIds.length
        ? db.collection<UserDocument>("users").find({ _id: { $in: studentIds } }).toArray()
        : [],
      batchIds.length
        ? db.collection<BatchDocument>("batches").find({ _id: { $in: batchIds } }).toArray()
        : [],
      paymentIds.length
        ? db.collection<PaymentDocument>("payments").find({ _id: { $in: paymentIds } }).toArray()
        : [],
    ]);

    const studentMap = new Map(students.map((s) => [s._id!.toHexString(), s]));
    const batchMap = new Map(batchesForRecent.map((b) => [b._id!.toHexString(), b]));
    const paymentMap = new Map(paymentsForRecent.map((p) => [p._id!.toHexString(), p]));

    const recentEnrollments = recentEnrollmentsRaw.map((e) => {
      const s = studentMap.get(e.studentId.toHexString());
      const b = batchMap.get(e.batchId.toHexString());
      const cId = e.courseId ?? b?.courseId;
      const c = cId ? courseMap.get(cId.toHexString()) : undefined;
      const p = e.paymentId ? paymentMap.get(e.paymentId.toHexString()) : undefined;
      return {
        id: e._id!.toHexString(),
        studentName: s?.fullName || "Student",
        studentEmail: s?.email || "",
        courseTitle: c?.title || b?.language || "Course",
        batchName: b?.batchName || b?.batchCode || b?.code || "Batch",
        paymentStatus: p?.paymentStatus || (e.paymentId ? "captured" : "manual"),
        enrollmentStatus: e.enrollmentStatus || e.status || "active",
        enrolledAt: e.enrolledAt.toISOString(),
      };
    });

    // Hydrate upcoming classes
    const classTeacherIds = upcomingClassesRaw.map((c) => c.teacherId);
    const classBatchIds = upcomingClassesRaw.map((c) => c.batchId);
    const [classTeachers, classBatches] = await Promise.all([
      classTeacherIds.length
        ? db.collection<UserDocument>("users").find({ _id: { $in: classTeacherIds } }).toArray()
        : [],
      classBatchIds.length
        ? db.collection<BatchDocument>("batches").find({ _id: { $in: classBatchIds } }).toArray()
        : [],
    ]);
    const ctMap = new Map(classTeachers.map((t) => [t._id!.toHexString(), t]));
    const cbMap = new Map(classBatches.map((b) => [b._id!.toHexString(), b]));

    const upcomingClasses = upcomingClassesRaw.map((cls) => {
      const b = cbMap.get(cls.batchId.toHexString());
      const c = b?.courseId ? courseMap.get(b.courseId.toHexString()) : undefined;
      const t = ctMap.get(cls.teacherId.toHexString());
      return {
        id: cls._id!.toHexString(),
        title: cls.title,
        courseName: c?.title || b?.language || "Course",
        batchName: b?.batchName || b?.batchCode || "Batch",
        teacherName: t?.fullName || "Instructor",
        scheduledAt: cls.scheduledAt.toISOString(),
        status: cls.status,
      };
    });

    const coursesNeedingAttention = allCourses
      .filter((c) => c.status === "draft")
      .slice(0, 5)
      .map((c) => ({
        id: c._id!.toHexString(),
        title: c.title,
        status: c.status,
        reason: "Draft course — not yet published",
      }));

    return NextResponse.json({
      adminEmail: admin.email,
      kpis: {
        totalStudents,
        activeStudents,
        totalCourses,
        activeBatches,
        totalTeachers,
        pendingEnrollments,
        totalRevenue,
        pendingPayments,
      },
      charts: {
        enrollmentsByMonth,
        revenueByMonth,
        coursePopularity,
        batchUtilization,
      },
      recentActivity: recentLogs.map((log) => ({
        id: log._id!.toHexString(),
        action: log.action,
        actorEmail: log.actorEmail,
        actorRole: log.actorRole,
        createdAt: log.createdAt.toISOString(),
      })),
      recentEnrollments,
      upcomingClasses,
      coursesNeedingAttention,
    });
  } catch (err) {
    console.error("admin/overview GET error:", err);
    return NextResponse.json({ error: "Failed to load admin overview." }, { status: 500 });
  }
}
