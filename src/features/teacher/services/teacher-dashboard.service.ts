import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AssignmentDocument } from "@/models/assignment";
import type { AuditLogDocument } from "@/models/auditLog";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { SubmissionDocument } from "@/models/submission";
import type { UserDocument } from "@/models/user";
import type { TeacherDashboardPayload, TeacherSessionDTO } from "../types/teacher.types";

function isSessionEnded(s: ClassSessionDocument): boolean {
  if (s.status === "completed") return true;
  return Date.now() >= s.scheduledAt.getTime() + s.durationMinutes * 60 * 1000;
}

export async function getTeacherDashboardData(
  teacherDoc: UserDocument
): Promise<TeacherDashboardPayload> {
  const db = await getDb();
  const teacherId = teacherDoc._id!;

  const batches = await db
    .collection<BatchDocument>("batches")
    .find({ teacherId })
    .toArray();

  const batchIds = batches.map((b) => b._id!);
  const courseIds = batches.map((b) => b.courseId).filter((id): id is ObjectId => Boolean(id));

  const [courses, enrollments, sessions, assignments, submissions, auditLogs] =
    await Promise.all([
      courseIds.length
        ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray()
        : [],
      batchIds.length
        ? db
            .collection<EnrollmentDocument>("enrollments")
            .find({
              batchId: { $in: batchIds },
              $or: [{ enrollmentStatus: "active" }, { status: "active" }],
            })
            .toArray()
        : [],
      batchIds.length
        ? db
            .collection<ClassSessionDocument>("classSessions")
            .find({ batchId: { $in: batchIds }, status: { $ne: "cancelled" } })
            .sort({ scheduledAt: 1 })
            .toArray()
        : [],
      batchIds.length
        ? db
            .collection<AssignmentDocument>("assignments")
            .find({ batchId: { $in: batchIds } })
            .toArray()
        : [],
      batchIds.length
        ? db
            .collection<SubmissionDocument>("submissions")
            .find({ batchId: { $in: batchIds }, status: "submitted" })
            .toArray()
        : [],
      db
        .collection<AuditLogDocument>("auditLogs")
        .find({ actorId: teacherId })
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray(),
    ]);

  const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
  const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));
  const enrolledCountByBatch = new Map<string, number>();
  const uniqueStudents = new Set<string>();

  for (const e of enrollments) {
    uniqueStudents.add(e.studentId.toHexString());
    const key = e.batchId.toHexString();
    enrolledCountByBatch.set(key, (enrolledCountByBatch.get(key) || 0) + 1);
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const sessionDTOs: TeacherSessionDTO[] = sessions.map((s) => {
    const b = batchMap.get(s.batchId.toHexString());
    const c = b?.courseId ? courseMap.get(b.courseId.toHexString()) : undefined;
    const ended = isSessionEnded(s);
    return {
      id: s._id!.toHexString(),
      batchId: s.batchId.toHexString(),
      batchName: b?.batchName || b?.batchCode || "Batch",
      batchCode: b?.batchCode || b?.code || "",
      courseTitle: c?.title || `${b?.language || ""} ${b?.level || ""}`.trim(),
      title: s.title,
      topic: s.topic,
      scheduledAt: s.scheduledAt.toISOString(),
      durationMinutes: s.durationMinutes,
      timezone: b?.timezone || "IST (UTC+5:30)",
      status: s.status,
      meetingUrl: s.meetingUrl || b?.meetingLink || null,
      notes: s.notes,
      enrolledCount: enrolledCountByBatch.get(s.batchId.toHexString()) ?? b?.enrolledCount ?? 0,
      attendanceStatus: s.attendanceStatus === "submitted" ? "submitted" : "pending",
      attendanceSubmittedAt: s.attendanceSubmittedAt ? s.attendanceSubmittedAt.toISOString() : null,
      isEnded: ended,
    };
  });

  const todaySchedule = sessionDTOs.filter((s) => {
    const dt = new Date(s.scheduledAt).getTime();
    return dt >= startOfToday.getTime() && dt <= endOfToday.getTime();
  });

  const upcomingClasses = sessionDTOs.filter(
    (s) => new Date(s.scheduledAt).getTime() >= now.getTime() && s.status !== "completed"
  );

  const conductedSessions = sessionDTOs.filter((s) => s.isEnded);
  const pendingAttendanceSessions = conductedSessions.filter(
    (s) => s.attendanceStatus === "pending"
  );

  // Only count submissions for assignments belonging to teacher's batches
  const assignmentIds = new Set(assignments.map((a) => a._id!.toHexString()));
  const pendingAssignmentsToReview = submissions.filter((sub) =>
    assignmentIds.has(sub.assignmentId.toHexString())
  ).length;

  return {
    profile: {
      id: teacherId.toHexString(),
      fullName: teacherDoc.fullName,
      firstName: teacherDoc.fullName.trim().split(" ")[0] || "Instructor",
      email: teacherDoc.email,
      phone: teacherDoc.phone ?? "",
      preferredLanguage: teacherDoc.preferredLanguage,
    },
    stats: {
      assignedBatches: batches.length,
      totalAssignedStudents: uniqueStudents.size,
      upcomingClasses: upcomingClasses.length,
      classesConducted: conductedSessions.length,
      attendancePending: pendingAttendanceSessions.length,
      pendingAssignmentsToReview,
    },
    todaySchedule,
    upcomingClasses: upcomingClasses.slice(0, 6),
    pendingAttendanceSessions: pendingAttendanceSessions.slice(0, 6),
    recentActivity: auditLogs.map((l) => ({
      id: l._id!.toHexString(),
      action: l.action,
      createdAt: l.createdAt.toISOString(),
      metadata: l.metadata,
    })),
  };
}
