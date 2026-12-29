import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
import type { NotificationDocument } from "@/models/notification";
import type { UserDocument } from "@/models/user";
import { getStudentEnrollments } from "@/features/enrollments/services/enrollment.service";
import { toCourseDTO } from "@/features/courses/services/course.service";
import { getStudentAttendanceSummary } from "./student-attendance.service";
import type { CourseDTO } from "@/features/courses/types/course.types";
import type {
  StudentAnnouncementDTO,
  StudentClassSessionDTO,
  StudentDashboardPayload,
} from "../types/student.types";

export async function getStudentPortalDashboard(
  userDoc: UserDocument
): Promise<StudentDashboardPayload> {
  const db = await getDb();
  const studentId = userDoc._id!;

  const { active, history } = await getStudentEnrollments(studentId);
  const completedCourses = history.filter((h) => h.enrollmentStatus === "completed").length;

  const activeBatchObjectIds = active
    .map((e) => e.batchId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  const now = new Date();

  const [
    upcomingSessionsRaw,
    announcementsRaw,
    unreadNotifications,
    featuredCoursesRaw,
    attendanceSummary,
  ] = await Promise.all([
    activeBatchObjectIds.length
      ? db
          .collection<ClassSessionDocument>("classSessions")
          .find({
            batchId: { $in: activeBatchObjectIds },
            scheduledAt: { $gte: now },
            status: { $in: ["scheduled", "live"] },
          })
          .sort({ scheduledAt: 1 })
          .toArray()
      : [],
    db
      .collection("announcements")
      .find({
        status: { $ne: "draft" },
        $or: [
          { targetRole: { $in: ["all", "student"] }, batchId: { $in: [null, undefined] } },
          ...(activeBatchObjectIds.length
            ? [{ batchId: { $in: activeBatchObjectIds } }]
            : []),
        ],
      })
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(6)
      .toArray(),
    db.collection<NotificationDocument>("notifications").countDocuments({
      userId: studentId,
      isRead: false,
    }),
    active.length === 0
      ? db
          .collection<CourseDocument>("courses")
          .find({ status: "published" })
          .sort({ isFeatured: -1, createdAt: -1 })
          .limit(3)
          .toArray()
      : [],
    getStudentAttendanceSummary(studentId),
  ]);

  const batchEnrollmentMap = new Map(active.map((e) => [e.batchId, e]));
  const teacherIds = upcomingSessionsRaw.map((s) => s.teacherId);
  const uniqueTeacherIds = Array.from(
    new Set(teacherIds.map((id) => id.toHexString()))
  ).map((id) => new ObjectId(id));

  const teachers = uniqueTeacherIds.length
    ? await db
        .collection<UserDocument>("users")
        .find({ _id: { $in: uniqueTeacherIds } })
        .toArray()
    : [];
  const teacherMap = new Map(teachers.map((t) => [t._id!.toHexString(), t]));

  const upcomingClasses: StudentClassSessionDTO[] = upcomingSessionsRaw.map((s) => {
    const enr = batchEnrollmentMap.get(s.batchId.toHexString());
    const teacher = teacherMap.get(s.teacherId.toHexString());
    return {
      id: s._id!.toHexString(),
      batchId: s.batchId.toHexString(),
      batchName: enr?.batch?.batchName || "Batch",
      batchCode: enr?.batch?.batchCode || "",
      courseId: enr?.courseId ?? null,
      courseTitle: enr?.course?.title || enr?.batch?.batchName || "Course",
      language: enr?.course?.language || "",
      teacherName: teacher?.fullName || enr?.batch?.teacher?.fullName || "Instructor",
      title: s.title,
      topic: s.topic,
      scheduledAt: s.scheduledAt.toISOString(),
      durationMinutes: s.durationMinutes,
      timezone: enr?.batch?.timezone || "IST (UTC+5:30)",
      status: s.status,
      meetingUrl: s.meetingUrl || enr?.batch?.meetingLink || null,
    };
  });

  const nextClassByBatch = new Map<string, StudentClassSessionDTO>();
  for (const cls of upcomingClasses) {
    if (!nextClassByBatch.has(cls.batchId)) {
      nextClassByBatch.set(cls.batchId, cls);
    }
  }

  const activeEnrollments = active.map((e) => ({
    ...e,
    nextClass: nextClassByBatch.get(e.batchId) ?? null,
  }));

  const announcements: StudentAnnouncementDTO[] = announcementsRaw.map((a) => ({
    id: a._id!.toHexString(),
    title: a.title,
    body: a.body,
    targetRole: String(a.targetRole || "all"),
    batchId: a.batchId ? a.batchId.toHexString() : null,
    isPinned: Boolean(a.isPinned),
    publishedAt: (a.publishedAt ? new Date(a.publishedAt) : a.createdAt).toISOString(),
  }));

  let featuredCourses: CourseDTO[] = [];
  if (featuredCoursesRaw.length > 0) {
    const cIds = featuredCoursesRaw.map((c) => c._id!);
    const openBatches = await db
      .collection<BatchDocument>("batches")
      .aggregate<{ _id: ObjectId; count: number }>([
        {
          $match: {
            courseId: { $in: cIds },
            status: "open",
            $expr: { $lt: ["$enrolledCount", "$capacity"] },
          },
        },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ])
      .toArray();
    const openMap = new Map(openBatches.map((o) => [o._id.toHexString(), o.count]));
    featuredCourses = featuredCoursesRaw.map((c) =>
      toCourseDTO(c, { openBatchCount: openMap.get(c._id!.toHexString()) ?? 0 })
    );
  }

  return {
    profile: {
      id: studentId.toHexString(),
      fullName: userDoc.fullName,
      firstName: userDoc.fullName.trim().split(" ")[0] || "Student",
      email: userDoc.email,
      phone: userDoc.phone ?? "",
      preferredLanguage: userDoc.preferredLanguage,
      createdAt: userDoc.createdAt.toISOString(),
    },
    stats: {
      activeCourses: active.length,
      upcomingClasses: upcomingClasses.length,
      completedCourses,
      unreadNotifications,
      attendanceRate: attendanceSummary.attendanceRate,
      markedSessions: attendanceSummary.totalMarkedSessions,
    },
    activeEnrollments,
    historyEnrollments: history,
    upcomingClasses,
    announcements,
    featuredCourses,
  };
}
