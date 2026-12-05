import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { UserDocument } from "@/models/user";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();
    const accountStatus = searchParams.get("accountStatus") || "All";
    const enrollmentFilter = searchParams.get("enrollmentStatus") || "All";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 12)));

    const db = await getDb();
    const query: Record<string, unknown> = { role: "student" };

    if (accountStatus === "active") {
      query.isActive = { $ne: false };
    } else if (accountStatus === "inactive") {
      query.isActive = false;
    }

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [{ fullName: regex }, { email: regex }];
    }

    const usersColl = db.collection<UserDocument>("users");
    const [allMatchingStudents, totalAllStudents, activeAllStudents, recentRegistrations] =
      await Promise.all([
        usersColl.find(query).sort({ createdAt: -1 }).toArray(),
        usersColl.countDocuments({ role: "student" }),
        usersColl.countDocuments({ role: "student", isActive: { $ne: false } }),
        usersColl.countDocuments({
          role: "student",
          createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        }),
      ]);

    const studentIds = allMatchingStudents.map((s) => s._id!);
    const enrollments = studentIds.length
      ? await db
          .collection<EnrollmentDocument>("enrollments")
          .find({ studentId: { $in: studentIds } })
          .toArray()
      : [];

    const batchIds = enrollments.map((e) => e.batchId);
    const courseIds = enrollments
      .map((e) => e.courseId)
      .filter((id): id is ObjectId => Boolean(id));

    const [batches, courses] = await Promise.all([
      batchIds.length
        ? db.collection<BatchDocument>("batches").find({ _id: { $in: batchIds } }).toArray()
        : [],
      courseIds.length
        ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray()
        : [],
    ]);

    const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
    const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));

    const enrollmentsByStudent = new Map<string, EnrollmentDocument[]>();
    for (const e of enrollments) {
      const key = e.studentId.toHexString();
      const arr = enrollmentsByStudent.get(key) || [];
      arr.push(e);
      enrollmentsByStudent.set(key, arr);
    }

    const studentsWithActive = await db
      .collection<EnrollmentDocument>("enrollments")
      .distinct("studentId", {
        $or: [{ enrollmentStatus: "active" }, { status: "active" }],
      });

    let enriched = allMatchingStudents.map((s) => {
      const sEnrolls = enrollmentsByStudent.get(s._id!.toHexString()) || [];
      const activeEnrolls = sEnrolls.filter(
        (e) => (e.enrollmentStatus || e.status) === "active"
      );
      const primary = activeEnrolls[0] || sEnrolls[0];
      const primaryBatch = primary ? batchMap.get(primary.batchId.toHexString()) : undefined;
      const primaryCourse = primary?.courseId
        ? courseMap.get(primary.courseId.toHexString())
        : primaryBatch?.courseId
        ? courseMap.get(primaryBatch.courseId.toHexString())
        : undefined;

      return {
        id: s._id!.toHexString(),
        fullName: s.fullName,
        email: s.email,
        phone: s.phone ?? "",
        preferredLanguage: s.preferredLanguage,
        isActive: s.isActive !== false,
        enrolledCoursesCount: activeEnrolls.length,
        primaryCourseTitle: primaryCourse?.title || null,
        primaryBatchName: primaryBatch?.batchName || primaryBatch?.batchCode || null,
        hasActiveEnrollment: activeEnrolls.length > 0,
        createdAt: s.createdAt.toISOString(),
      };
    });

    if (enrollmentFilter === "enrolled") {
      enriched = enriched.filter((s) => s.hasActiveEnrollment);
    } else if (enrollmentFilter === "unassigned") {
      enriched = enriched.filter((s) => !s.hasActiveEnrollment);
    }

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = enriched.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      summary: {
        totalStudents: totalAllStudents,
        activeStudents: activeAllStudents,
        newRegistrations: recentRegistrations,
        studentsWithActiveEnrollments: studentsWithActive.length,
      },
      students: paged,
      total,
      page,
      totalPages,
    });
  } catch (err) {
    console.error("admin/students GET error:", err);
    return NextResponse.json({ error: "Failed to load students." }, { status: 500 });
  }
}
