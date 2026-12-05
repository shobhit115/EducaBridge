import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AssignmentDocument } from "@/models/assignment";
import type { AttendanceDocument } from "@/models/attendance";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { SubmissionDocument } from "@/models/submission";
import type { UserDocument } from "@/models/user";
import type { TeacherBatchDTO } from "../types/teacher.types";

export async function listTeacherAssignedBatches(
  teacherId: ObjectId
): Promise<TeacherBatchDTO[]> {
  const db = await getDb();
  const batches = await db
    .collection<BatchDocument>("batches")
    .find({ teacherId })
    .sort({ createdAt: -1 })
    .toArray();

  if (batches.length === 0) return [];

  const batchIds = batches.map((b) => b._id!);
  const courseIds = batches.map((b) => b.courseId).filter((id): id is ObjectId => Boolean(id));

  const [courses, enrollments] = await Promise.all([
    courseIds.length
      ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray()
      : [],
    db
      .collection<EnrollmentDocument>("enrollments")
      .find({
        batchId: { $in: batchIds },
        $or: [{ enrollmentStatus: "active" }, { status: "active" }],
      })
      .toArray(),
  ]);

  const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));
  const countMap = new Map<string, number>();
  for (const e of enrollments) {
    const key = e.batchId.toHexString();
    countMap.set(key, (countMap.get(key) || 0) + 1);
  }

  return batches.map((b) => {
    const c = b.courseId ? courseMap.get(b.courseId.toHexString()) : undefined;
    return {
      id: b._id!.toHexString(),
      batchName: b.batchName || b.batchCode || b.code || "Batch",
      batchCode: b.batchCode || b.code || "",
      batchType: b.batchType || "weekday",
      courseId: b.courseId ? b.courseId.toHexString() : null,
      courseTitle: c?.title || `${b.language} ${b.level}`,
      language: b.language,
      level: b.level,
      schedule: b.schedule,
      classTimings: b.classTimings || b.schedule,
      timezone: b.timezone || "IST (UTC+5:30)",
      startDate: b.startDate ? b.startDate.toISOString() : null,
      endDate: b.endDate ? b.endDate.toISOString() : null,
      capacity: b.capacity ?? 15,
      enrolledCount: countMap.get(b._id!.toHexString()) ?? b.enrolledCount ?? 0,
      meetingLink: b.meetingLink ?? null,
      status: b.status,
    };
  });
}

export async function getTeacherBatchDetail(teacherDoc: UserDocument, batchId: string) {
  if (!ObjectId.isValid(batchId)) return null;
  const db = await getDb();
  const batchObjId = new ObjectId(batchId);
  const teacherId = teacherDoc._id!;

  const batch = await db.collection<BatchDocument>("batches").findOne({
    _id: batchObjId,
    teacherId,
  });
  if (!batch) return null;

  const [course, enrollments, sessions, assignments, submissions, attendanceDocs] =
    await Promise.all([
      batch.courseId
        ? db.collection<CourseDocument>("courses").findOne({ _id: batch.courseId })
        : null,
      db
        .collection<EnrollmentDocument>("enrollments")
        .find({
          batchId: batchObjId,
          $or: [{ enrollmentStatus: "active" }, { status: "active" }],
        })
        .toArray(),
      db
        .collection<ClassSessionDocument>("classSessions")
        .find({ batchId: batchObjId })
        .sort({ scheduledAt: 1 })
        .toArray(),
      db
        .collection<AssignmentDocument>("assignments")
        .find({ batchId: batchObjId })
        .sort({ dueAt: 1 })
        .toArray(),
      db.collection<SubmissionDocument>("submissions").find({ batchId: batchObjId }).toArray(),
      db.collection<AttendanceDocument>("attendance").find({ batchId: batchObjId }).toArray(),
    ]);

  const studentIds = enrollments.map((e) => e.studentId);
  const students = studentIds.length
    ? await db
        .collection<UserDocument>("users")
        .find({ _id: { $in: studentIds } })
        .sort({ fullName: 1 })
        .toArray()
    : [];

  // Eligible sessions for attendance percentage (exclude cancelled & not-yet-submitted)
  const submittedSessionIds = new Set(
    sessions
      .filter((s) => s.status !== "cancelled" && s.attendanceStatus === "submitted")
      .map((s) => s._id!.toHexString())
  );
  const eligibleSessionCount = submittedSessionIds.size;

  const studentAttendance = new Map<string, number>();
  for (const a of attendanceDocs) {
    if (!submittedSessionIds.has(a.sessionId.toHexString())) continue;
    if (a.status === "present" || a.status === "late") {
      const key = a.studentId.toHexString();
      studentAttendance.set(key, (studentAttendance.get(key) || 0) + 1);
    }
  }

  const subCountByStudent = new Map<string, number>();
  for (const s of submissions) {
    const key = s.studentId.toHexString();
    subCountByStudent.set(key, (subCountByStudent.get(key) || 0) + 1);
  }

  const enrollmentMap = new Map(enrollments.map((e) => [e.studentId.toHexString(), e]));

  return {
    batch: {
      id: batch._id!.toHexString(),
      batchName: batch.batchName || batch.batchCode || batch.code || "Batch",
      batchCode: batch.batchCode || batch.code || "",
      batchType: batch.batchType || "weekday",
      courseTitle: course?.title || `${batch.language} ${batch.level}`,
      language: batch.language,
      level: batch.level,
      schedule: batch.schedule,
      classTimings: batch.classTimings || batch.schedule,
      timezone: batch.timezone || "IST (UTC+5:30)",
      startDate: batch.startDate ? batch.startDate.toISOString() : null,
      endDate: batch.endDate ? batch.endDate.toISOString() : null,
      teacherName: teacherDoc.fullName,
      meetingLink: batch.meetingLink ?? null,
      status: batch.status,
      capacity: batch.capacity ?? 15,
      enrolledCount: enrollments.length,
    },
    students: students.map((s) => {
      const idStr = s._id!.toHexString();
      const attended = studentAttendance.get(idStr) || 0;
      const attendancePercent =
        eligibleSessionCount > 0 ? Math.round((attended / eligibleSessionCount) * 100) : null;
      const submittedCount = subCountByStudent.get(idStr) || 0;
      const enr = enrollmentMap.get(idStr);

      return {
        id: idStr,
        fullName: s.fullName,
        email: s.email,
        enrollmentStatus: enr?.enrollmentStatus || enr?.status || "active",
        attendancePercent,
        assignmentSummary:
          assignments.length > 0 ? `${submittedCount}/${assignments.length} submitted` : "No assignments",
      };
    }),
    sessions: sessions.map((s) => ({
      id: s._id!.toHexString(),
      title: s.title,
      scheduledAt: s.scheduledAt.toISOString(),
      durationMinutes: s.durationMinutes,
      status: s.status,
      attendanceStatus: s.attendanceStatus === "submitted" ? "submitted" : "pending",
      meetingUrl: s.meetingUrl || batch.meetingLink || null,
      notes: s.notes || "",
    })),
    assignments: assignments.map((a) => ({
      id: a._id!.toHexString(),
      title: a.title,
      dueAt: a.dueAt.toISOString(),
      maxScore: a.maxScore,
    })),
  };
}
