import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type {
  AttendanceCorrectionDocument,
  AttendanceDocument,
  AttendanceStatus,
} from "@/models/attendance";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { UserDocument } from "@/models/user";
import { recordAuditLog } from "@/services/audit.service";
import { validateAttendanceSubmission } from "../schemas/attendance.schema";
import type { AttendanceSessionDetail } from "../types/attendance.types";

const CORRECTION_WINDOW_DAYS = 7;

function isSessionEnded(session: ClassSessionDocument): boolean {
  if (session.status === "completed") return true;
  const endMs = session.scheduledAt.getTime() + session.durationMinutes * 60 * 1000;
  return Date.now() >= endMs;
}

export async function getTeacherAttendanceOverview(teacherId: ObjectId) {
  const db = await getDb();
  const batches = await db
    .collection<BatchDocument>("batches")
    .find({ teacherId })
    .toArray();

  if (batches.length === 0) {
    return {
      stats: {
        sessionsConducted: 0,
        attendanceCompleted: 0,
        attendancePending: 0,
        averageAttendancePercent: null as number | null,
      },
      sessions: [],
    };
  }

  const batchIds = batches.map((b) => b._id!);
  const courseIds = batches.map((b) => b.courseId).filter((id): id is ObjectId => Boolean(id));

  const [courses, sessions, enrollments, attendanceDocs] = await Promise.all([
    courseIds.length
      ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray()
      : [],
    db
      .collection<ClassSessionDocument>("classSessions")
      .find({ batchId: { $in: batchIds }, status: { $ne: "cancelled" } })
      .sort({ scheduledAt: -1 })
      .toArray(),
    db
      .collection<EnrollmentDocument>("enrollments")
      .find({
        batchId: { $in: batchIds },
        $or: [{ enrollmentStatus: "active" }, { status: "active" }],
      })
      .toArray(),
    db.collection<AttendanceDocument>("attendance").find({ batchId: { $in: batchIds } }).toArray(),
  ]);

  const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
  const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));
  const enrolledCountByBatch = new Map<string, number>();
  for (const e of enrollments) {
    const key = e.batchId.toHexString();
    enrolledCountByBatch.set(key, (enrolledCountByBatch.get(key) || 0) + 1);
  }

  const formattedSessions = sessions
    .filter((s) => isSessionEnded(s))
    .map((s) => {
      const b = batchMap.get(s.batchId.toHexString());
      const c = b?.courseId ? courseMap.get(b.courseId.toHexString()) : undefined;
      const attStatus: "pending" | "submitted" = s.attendanceStatus === "submitted" ? "submitted" : "pending";
      return {
        id: s._id!.toHexString(),
        batchId: s.batchId.toHexString(),
        batchName: b?.batchName || b?.batchCode || "Batch",
        batchCode: b?.batchCode || b?.code || "",
        courseTitle: c?.title || `${b?.language || ""} ${b?.level || ""}`.trim(),
        title: s.title,
        scheduledAt: s.scheduledAt.toISOString(),
        durationMinutes: s.durationMinutes,
        timezone: b?.timezone || "IST (UTC+5:30)",
        status: s.status,
        enrolledCount: enrolledCountByBatch.get(s.batchId.toHexString()) ?? b?.enrolledCount ?? 0,
        attendanceStatus: attStatus,
        attendanceSubmittedAt: s.attendanceSubmittedAt ? s.attendanceSubmittedAt.toISOString() : null,
      };
    });

  const attendanceCompleted = formattedSessions.filter(
    (s) => s.attendanceStatus === "submitted"
  ).length;
  const attendancePending = formattedSessions.filter(
    (s) => s.attendanceStatus === "pending"
  ).length;

  const validSessionIds = new Set(sessions.map((s) => s._id!.toHexString()));
  const validAttendanceDocs = attendanceDocs.filter((a) =>
    validSessionIds.has(a.sessionId.toHexString())
  );

  let averageAttendancePercent: number | null = null;
  if (validAttendanceDocs.length > 0) {
    const attended = validAttendanceDocs.filter(
      (a) => a.status === "present" || a.status === "late"
    ).length;
    averageAttendancePercent = Math.round(
      (attended / validAttendanceDocs.length) * 100
    );
  }

  return {
    stats: {
      sessionsConducted: formattedSessions.length,
      attendanceCompleted,
      attendancePending,
      averageAttendancePercent,
    },
    sessions: formattedSessions,
  };
}

export async function getAttendanceSessionDetail(params: {
  teacherId: ObjectId;
  batchId: string;
  sessionId: string;
}): Promise<AttendanceSessionDetail | null> {
  if (!ObjectId.isValid(params.batchId) || !ObjectId.isValid(params.sessionId)) {
    return null;
  }

  const db = await getDb();
  const batchObjId = new ObjectId(params.batchId);
  const sessionObjId = new ObjectId(params.sessionId);

  const batch = await db.collection<BatchDocument>("batches").findOne({
    _id: batchObjId,
    teacherId: params.teacherId,
  });
  if (!batch) return null;

  const session = await db.collection<ClassSessionDocument>("classSessions").findOne({
    _id: sessionObjId,
    batchId: batchObjId,
  });
  if (!session) return null;

  const [course, enrollments, existingAttendance, correctionsRaw] = await Promise.all([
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
      .collection<AttendanceDocument>("attendance")
      .find({ sessionId: sessionObjId })
      .toArray(),
    db
      .collection<AttendanceCorrectionDocument>("attendanceCorrections")
      .find({ sessionId: sessionObjId })
      .sort({ correctedAt: -1 })
      .toArray(),
  ]);

  const studentIds = enrollments.map((e) => e.studentId);
  const students = studentIds.length
    ? await db
        .collection<UserDocument>("users")
        .find({ _id: { $in: studentIds } })
        .sort({ fullName: 1 })
        .toArray()
    : [];

  const attByStudent = new Map(existingAttendance.map((a) => [a.studentId.toHexString(), a]));
  const studentMap = new Map(students.map((s) => [s._id!.toHexString(), s]));
  const enrollmentMap = new Map(enrollments.map((e) => [e.studentId.toHexString(), e]));

  const ended = isSessionEnded(session);
  const submitted = session.attendanceStatus === "submitted";
  const canSubmit = ended && !submitted && session.status !== "cancelled";
  const canCorrect =
    submitted &&
    session.attendanceSubmittedAt !== undefined &&
    session.attendanceSubmittedAt !== null &&
    Date.now() - session.attendanceSubmittedAt.getTime() <=
      CORRECTION_WINDOW_DAYS * 24 * 60 * 60 * 1000;

  return {
    session: {
      id: session._id!.toHexString(),
      batchId: batch._id!.toHexString(),
      batchName: batch.batchName || batch.batchCode || "Batch",
      batchCode: batch.batchCode || batch.code || "",
      courseTitle: course?.title || `${batch.language} ${batch.level}`,
      title: session.title,
      scheduledAt: session.scheduledAt.toISOString(),
      durationMinutes: session.durationMinutes,
      timezone: batch.timezone || "IST (UTC+5:30)",
      status: session.status,
      attendanceStatus: submitted ? "submitted" : "pending",
      attendanceSubmittedAt: session.attendanceSubmittedAt
        ? session.attendanceSubmittedAt.toISOString()
        : null,
      isEnded: ended,
      canSubmit,
      canCorrect,
    },
    students: students.map((s) => {
      const idStr = s._id!.toHexString();
      const att = attByStudent.get(idStr);
      const enr = enrollmentMap.get(idStr);
      return {
        studentId: idStr,
        fullName: s.fullName,
        email: s.email,
        enrollmentStatus: enr?.enrollmentStatus || enr?.status || "active",
        status: att ? att.status : "unmarked",
        remarks: att?.remarks || "",
        attendanceId: att?._id?.toHexString(),
      };
    }),
    corrections: correctionsRaw.map((c) => ({
      id: c._id!.toHexString(),
      studentName: studentMap.get(c.studentId.toHexString())?.fullName || "Student",
      originalStatus: c.originalStatus,
      updatedStatus: c.updatedStatus,
      reason: c.reason,
      correctedByEmail: c.correctedByEmail,
      correctedAt: c.correctedAt.toISOString(),
    })),
  };
}

export async function submitTeacherAttendance(params: {
  teacherId: ObjectId;
  teacherEmail: string;
  batchId: string;
  sessionId: string;
  entries: unknown;
}): Promise<{ success: true } | { success: false; error: string; status: number }> {
  if (!ObjectId.isValid(params.batchId) || !ObjectId.isValid(params.sessionId)) {
    return { success: false, error: "Invalid batchId or sessionId.", status: 400 };
  }

  const db = await getDb();
  const batchObjId = new ObjectId(params.batchId);
  const sessionObjId = new ObjectId(params.sessionId);

  // 1. Verify teacher owns batch
  const batch = await db.collection<BatchDocument>("batches").findOne({
    _id: batchObjId,
    teacherId: params.teacherId,
  });
  if (!batch) {
    return { success: false, error: "Forbidden: batch is not assigned to you.", status: 403 };
  }

  // 2. Verify session belongs to batch and is eligible
  const session = await db.collection<ClassSessionDocument>("classSessions").findOne({
    _id: sessionObjId,
    batchId: batchObjId,
  });
  if (!session) {
    return { success: false, error: "Class session not found.", status: 404 };
  }
  if (session.status === "cancelled") {
    return {
      success: false,
      error: "Attendance cannot be submitted for a cancelled session.",
      status: 400,
    };
  }
  if (!isSessionEnded(session)) {
    return {
      success: false,
      error: "Attendance can only be submitted after the scheduled class has ended.",
      status: 400,
    };
  }
  if (session.attendanceStatus === "submitted") {
    return {
      success: false,
      error: "Attendance has already been submitted for this session.",
      status: 409,
    };
  }

  // 3. Load active enrolled students & validate all are marked
  const enrollments = await db
    .collection<EnrollmentDocument>("enrollments")
    .find({
      batchId: batchObjId,
      $or: [{ enrollmentStatus: "active" }, { status: "active" }],
    })
    .toArray();

  const expectedIds = enrollments.map((e) => e.studentId.toHexString());
  if (expectedIds.length === 0) {
    return { success: false, error: "No active enrolled students in this batch.", status: 400 };
  }

  const validation = validateAttendanceSubmission(params.entries, expectedIds);
  if (!validation.valid) {
    return { success: false, error: validation.error, status: 400 };
  }

  // 4. Atomic lock on session so concurrent submissions cannot duplicate
  const now = new Date();
  const lockedSession = await db.collection<ClassSessionDocument>("classSessions").findOneAndUpdate(
    { _id: sessionObjId, attendanceStatus: { $ne: "submitted" } },
    {
      $set: {
        status: "completed",
        attendanceStatus: "submitted",
        attendanceSubmittedBy: params.teacherId,
        attendanceSubmittedAt: now,
        conductedAt: session.conductedAt ?? now,
        updatedAt: now,
      },
    }
  );

  if (!lockedSession) {
    return { success: false, error: "Attendance already submitted.", status: 409 };
  }

  const docs: AttendanceDocument[] = validation.entries.map((e) => ({
    sessionId: sessionObjId,
    batchId: batchObjId,
    courseId: batch.courseId ?? null,
    studentId: new ObjectId(e.studentId),
    teacherId: params.teacherId,
    status: e.status,
    remarks: e.remarks,
    markedAt: now,
    submittedAt: now,
    createdAt: now,
    updatedAt: now,
  }));

  await db.collection<AttendanceDocument>("attendance").insertMany(docs);

  await recordAuditLog({
    actorId: params.teacherId,
    actorEmail: params.teacherEmail,
    actorRole: "teacher",
    action: "teacher.submit_attendance",
    targetCollection: "classSessions",
    targetId: params.sessionId,
    metadata: { batchId: params.batchId, studentCount: docs.length },
  });

  return { success: true };
}

export async function correctTeacherAttendance(params: {
  teacherId: ObjectId;
  teacherEmail: string;
  batchId: string;
  sessionId: string;
  studentId: string;
  updatedStatus: AttendanceStatus;
  reason: string;
}): Promise<{ success: true } | { success: false; error: string; status: number }> {
  if (
    !ObjectId.isValid(params.batchId) ||
    !ObjectId.isValid(params.sessionId) ||
    !ObjectId.isValid(params.studentId)
  ) {
    return { success: false, error: "Invalid identifiers.", status: 400 };
  }
  if (params.reason.trim().length < 5) {
    return {
      success: false,
      error: "Please provide a clear reason (at least 5 characters) for this correction.",
      status: 400,
    };
  }

  const db = await getDb();
  const batchObjId = new ObjectId(params.batchId);
  const sessionObjId = new ObjectId(params.sessionId);
  const studentObjId = new ObjectId(params.studentId);

  const batch = await db.collection<BatchDocument>("batches").findOne({
    _id: batchObjId,
    teacherId: params.teacherId,
  });
  if (!batch) {
    return { success: false, error: "Forbidden: batch is not assigned to you.", status: 403 };
  }

  const session = await db.collection<ClassSessionDocument>("classSessions").findOne({
    _id: sessionObjId,
    batchId: batchObjId,
  });
  if (!session || session.attendanceStatus !== "submitted") {
    return { success: false, error: "Submitted attendance session not found.", status: 404 };
  }

  if (
    !session.attendanceSubmittedAt ||
    Date.now() - session.attendanceSubmittedAt.getTime() >
      CORRECTION_WINDOW_DAYS * 24 * 60 * 60 * 1000
  ) {
    return {
      success: false,
      error: "The 7-day correction window has expired. Please contact an administrator.",
      status: 403,
    };
  }

  const existing = await db.collection<AttendanceDocument>("attendance").findOne({
    sessionId: sessionObjId,
    studentId: studentObjId,
  });
  if (!existing) {
    return { success: false, error: "Attendance record not found.", status: 404 };
  }

  if (existing.status === params.updatedStatus) {
    return { success: false, error: "Updated status matches current status.", status: 400 };
  }

  const now = new Date();
  await db.collection<AttendanceDocument>("attendance").updateOne(
    { _id: existing._id },
    { $set: { status: params.updatedStatus, updatedAt: now } }
  );

  await db.collection<AttendanceCorrectionDocument>("attendanceCorrections").insertOne({
    attendanceId: existing._id!,
    sessionId: sessionObjId,
    batchId: batchObjId,
    studentId: studentObjId,
    originalStatus: existing.status,
    updatedStatus: params.updatedStatus,
    reason: params.reason.trim(),
    correctedById: params.teacherId,
    correctedByEmail: params.teacherEmail,
    correctedByRole: "teacher",
    correctedAt: now,
  });

  await recordAuditLog({
    actorId: params.teacherId,
    actorEmail: params.teacherEmail,
    actorRole: "teacher",
    action: "teacher.correct_attendance",
    targetCollection: "attendance",
    targetId: existing._id!.toHexString(),
    metadata: {
      sessionId: params.sessionId,
      studentId: params.studentId,
      originalStatus: existing.status,
      updatedStatus: params.updatedStatus,
    },
  });

  return { success: true };
}
