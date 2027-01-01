import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AttendanceDocument } from "@/models/attendance";
import type { BatchDocument, WeeklyScheduleSlot } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { UserDocument } from "@/models/user";
import type { BatchDTO, PlannedSessionInput } from "../types/batch.types";
import type { BatchPayload } from "../schemas/batch.schema";
import {
  detectPlannedOverlaps,
  generatePlannedSessions,
  toIsoFromDateAndTime,
} from "./schedule-generator";

async function assertNoTeacherSessionConflict(params: {
  teacherId: ObjectId | null;
  planned: { scheduledAt: Date; durationMinutes: number; title: string }[];
  excludeBatchId?: ObjectId;
}): Promise<void> {
  if (!params.teacherId || params.planned.length === 0) return;

  const db = await getDb();
  const minTime = new Date(
    Math.min(...params.planned.map((p) => p.scheduledAt.getTime())) - 6 * 3600 * 1000
  );
  const maxTime = new Date(
    Math.max(
      ...params.planned.map(
        (p) => p.scheduledAt.getTime() + p.durationMinutes * 60 * 1000
      )
    ) +
      6 * 3600 * 1000
  );

  const filter: Record<string, unknown> = {
    teacherId: params.teacherId,
    status: { $ne: "cancelled" },
    scheduledAt: { $gte: minTime, $lte: maxTime },
  };
  if (params.excludeBatchId) {
    filter.batchId = { $ne: params.excludeBatchId };
  }

  const existing = await db
    .collection<ClassSessionDocument>("classSessions")
    .find(filter)
    .toArray();

  for (const p of params.planned) {
    const pStart = p.scheduledAt.getTime();
    const pEnd = pStart + p.durationMinutes * 60 * 1000;
    for (const ex of existing) {
      const exStart = ex.scheduledAt.getTime();
      const exEnd = exStart + (ex.durationMinutes || 60) * 60 * 1000;
      if (pStart < exEnd && exStart < pEnd) {
        throw new Error(
          `Teacher has an overlapping session ("${ex.title}") at ${ex.scheduledAt.toLocaleString()}.`
        );
      }
    }
  }
}

export async function listBatchesForCourse(
  courseId: string,
  options: { includeMeetingLink: boolean; onlyOpen?: boolean }
): Promise<BatchDTO[]> {
  if (!ObjectId.isValid(courseId)) return [];
  const db = await getDb();
  const courseObjId = new ObjectId(courseId);

  const course = await db.collection<CourseDocument>("courses").findOne({ _id: courseObjId });
  const filter: Record<string, unknown> = { courseId: courseObjId };
  if (options.onlyOpen) {
    filter.status = "open";
  }

  const batches = await db
    .collection<BatchDocument>("batches")
    .find(filter)
    .sort({ startDate: 1, createdAt: -1 })
    .toArray();

  if (batches.length === 0) return [];

  const teacherIds = batches
    .map((b) => b.teacherId)
    .filter((id): id is ObjectId => Boolean(id));

  const teachers = teacherIds.length
    ? await db
        .collection<UserDocument>("users")
        .find({ _id: { $in: teacherIds } })
        .toArray()
    : [];

  const teacherMap = new Map(teachers.map((t) => [t._id!.toHexString(), t]));

  return batches.map((b) => {
    const teacher = b.teacherId ? teacherMap.get(b.teacherId.toHexString()) : undefined;
    const capacity = b.capacity ?? 15;
    const enrolledCount = b.enrolledCount ?? 0;
    const availableSeats = Math.max(0, capacity - enrolledCount);

    return {
      id: b._id!.toHexString(),
      courseId: b.courseId ? b.courseId.toHexString() : null,
      batchName: b.batchName || b.batchCode || b.code || "Cohort",
      batchCode: b.batchCode || b.code || "",
      batchType: b.batchType || "weekday",
      language: b.language,
      level: b.level,
      startDate: b.startDate ? b.startDate.toISOString() : null,
      endDate: b.endDate ? b.endDate.toISOString() : null,
      schedule: b.schedule,
      classTimings: b.classTimings || b.schedule,
      timezone: b.timezone || "IST (UTC+5:30)",
      sessionsPerWeek: b.sessionsPerWeek,
      defaultDurationMinutes: b.defaultDurationMinutes,
      weeklySchedule: b.weeklySchedule,
      holidays: b.holidays,
      teacherId: b.teacherId ? b.teacherId.toHexString() : null,
      teacher: teacher
        ? {
            id: teacher._id!.toHexString(),
            fullName: teacher.fullName,
            email: teacher.email,
          }
        : null,
      capacity,
      enrolledCount,
      availableSeats,
      price: b.price ?? course?.basePrice ?? null,
      ...(options.includeMeetingLink ? { meetingLink: b.meetingLink ?? null } : {}),
      status: b.status,
      createdAt: b.createdAt.toISOString(),
      updatedAt: (b.updatedAt ?? b.createdAt).toISOString(),
    };
  });
}

async function generateNextBatchCode(db: Awaited<ReturnType<typeof getDb>>): Promise<string> {
  const counters = db.collection<{ _id: string; seq: number }>("counters");
  const existingCounter = await counters.findOne({ _id: "batchCode" });

  if (!existingCounter) {
    const batches = await db
      .collection<BatchDocument>("batches")
      .find({}, { projection: { batchCode: 1, code: 1 } })
      .toArray();

    let maxNum = batches.length;
    for (const b of batches) {
      const code = String(b.batchCode || b.code || "");
      const m = /^EBA-(\d+)$/i.exec(code);
      if (m) {
        maxNum = Math.max(maxNum, Number(m[1]));
      }
    }

    try {
      await counters.insertOne({ _id: "batchCode", seq: maxNum });
    } catch {
      // Another concurrent request already initialized the counter
    }
  }

  const next = await counters.findOneAndUpdate(
    { _id: "batchCode" },
    { $inc: { seq: 1 } },
    { returnDocument: "after", upsert: true }
  );

  const seq = next?.seq ?? 1;
  return `EBA-${seq}`;
}

export async function createCourseBatch(
  payload: BatchPayload
): Promise<BatchDTO & { sessionsCreated: number }> {
  if (!ObjectId.isValid(payload.courseId)) {
    throw new Error("Invalid courseId.");
  }

  const db = await getDb();
  const courseObjId = new ObjectId(payload.courseId);
  const course = await db.collection<CourseDocument>("courses").findOne({ _id: courseObjId });
  if (!course) {
    throw new Error("Course not found.");
  }

  // Only published courses can have batches open for enrolment
  if (payload.status === "open" && course.status !== "published") {
    throw new Error(
      "Only published courses can have batches open for enrolment. Publish the course first or save this batch as Upcoming."
    );
  }

  // Always auto-assign sequential EBA-NUMBER code across all courses
  const batchCode = await generateNextBatchCode(db);

  const teacherObjId =
    payload.teacherId && ObjectId.isValid(payload.teacherId)
      ? new ObjectId(payload.teacherId)
      : null;

  // Resolve planned sessions from explicit preview or recurring pattern
  let plannedList: PlannedSessionInput[] = [];
  if (payload.plannedSessions && payload.plannedSessions.length > 0) {
    plannedList = payload.plannedSessions;
  } else if (
    payload.weeklySchedule &&
    payload.weeklySchedule.length > 0 &&
    payload.startDate &&
    payload.endDate
  ) {
    plannedList = generatePlannedSessions({
      startDate: payload.startDate,
      endDate: payload.endDate,
      weeklySchedule: payload.weeklySchedule,
      holidays: payload.holidays || [],
      timezone: payload.timezone,
      courseTitle: course.title,
    });
  }

  // Deduplicate by ISO timestamp and validate overlaps
  const dedupedMap = new Map<
    string,
    { scheduledAt: Date; endTime: Date; durationMinutes: number; sessionNumber: number; title: string; topic?: string }
  >();

  const normalizedForOverlap: { tempId: string; scheduledAtIso: string; durationMinutes: number }[] = [];

  for (let i = 0; i < plannedList.length; i++) {
    const p = plannedList[i];
    const iso =
      p.scheduledAtIso ||
      toIsoFromDateAndTime(p.date, p.startTime, payload.timezone);
    const scheduledAt = new Date(iso);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new Error(`Invalid date/time in planned session #${i + 1}.`);
    }
    const durationMinutes = Number(p.durationMinutes || payload.defaultDurationMinutes || 60);
    const endTime = new Date(scheduledAt.getTime() + durationMinutes * 60 * 1000);
    const key = scheduledAt.toISOString();

    if (!dedupedMap.has(key)) {
      dedupedMap.set(key, {
        scheduledAt,
        endTime,
        durationMinutes,
        sessionNumber: p.sessionNumber || dedupedMap.size + 1,
        title: (p.title || `${course.title} — Session ${dedupedMap.size + 1}`).trim(),
        topic: p.topic?.trim() || undefined,
      });
      normalizedForOverlap.push({
        tempId: key,
        scheduledAtIso: key,
        durationMinutes,
      });
    }
  }

  const internalOverlaps = detectPlannedOverlaps(normalizedForOverlap);
  if (internalOverlaps.length > 0) {
    throw new Error("Planned schedule contains overlapping class sessions.");
  }

  const sessionsToInsert = Array.from(dedupedMap.values()).sort(
    (a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime()
  );

  // Check teacher overlap across existing batches
  await assertNoTeacherSessionConflict({
    teacherId: teacherObjId,
    planned: sessionsToInsert,
  });

  const now = new Date();
  const doc: BatchDocument = {
    courseId: courseObjId,
    batchName: payload.batchName,
    batchCode,
    code: batchCode,
    batchType: payload.batchType,
    language: course.language,
    level: course.level,
    startDate: payload.startDate ? new Date(payload.startDate) : null,
    endDate: payload.endDate ? new Date(payload.endDate) : null,
    schedule: payload.schedule,
    classTimings: payload.classTimings,
    timezone: payload.timezone,
    sessionsPerWeek: payload.sessionsPerWeek,
    defaultDurationMinutes: payload.defaultDurationMinutes,
    weeklySchedule: payload.weeklySchedule,
    holidays: payload.holidays,
    teacherId: teacherObjId,
    capacity: payload.capacity,
    enrolledCount: 0,
    price: payload.price ?? null,
    meetingLink: payload.meetingLink ?? null,
    status: payload.status,
    createdAt: now,
    updatedAt: now,
  };

  const res = await db.collection<BatchDocument>("batches").insertOne(doc);
  const batchId = res.insertedId;

  let sessionsCreated = 0;
  if (sessionsToInsert.length > 0) {
    try {
      const sessionDocs: ClassSessionDocument[] = sessionsToInsert.map((s, idx) => ({
        batchId,
        teacherId: teacherObjId ?? new ObjectId("000000000000000000000000"),
        title: s.title,
        topic: s.topic,
        sessionNumber: idx + 1,
        scheduledAt: s.scheduledAt,
        endTime: s.endTime,
        durationMinutes: s.durationMinutes,
        meetingUrl: payload.meetingLink || "",
        status: "scheduled",
        attendanceStatus: "pending",
        createdAt: now,
        updatedAt: now,
      }));
      const insertRes = await db
        .collection<ClassSessionDocument>("classSessions")
        .insertMany(sessionDocs);
      sessionsCreated = insertRes.insertedCount;
    } catch (err) {
      // Roll back batch so we never leave an inconsistent batch without its schedule
      await db.collection<BatchDocument>("batches").deleteOne({ _id: batchId });
      throw err;
    }
  }

  return {
    id: batchId.toHexString(),
    courseId: courseObjId.toHexString(),
    batchName: doc.batchName,
    batchCode: doc.batchCode,
    batchType: doc.batchType,
    language: doc.language,
    level: doc.level,
    startDate: doc.startDate ? doc.startDate.toISOString() : null,
    endDate: doc.endDate ? doc.endDate.toISOString() : null,
    schedule: doc.schedule,
    classTimings: doc.classTimings,
    timezone: doc.timezone,
    sessionsPerWeek: doc.sessionsPerWeek,
    defaultDurationMinutes: doc.defaultDurationMinutes,
    weeklySchedule: doc.weeklySchedule,
    holidays: doc.holidays,
    teacherId: doc.teacherId ? doc.teacherId.toHexString() : null,
    teacher: null,
    capacity: doc.capacity,
    enrolledCount: 0,
    availableSeats: doc.capacity,
    price: doc.price ?? course.basePrice,
    meetingLink: doc.meetingLink ?? null,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    sessionsCreated,
  };
}

export async function updateCourseBatch(
  batchId: string,
  payload: Partial<BatchPayload>
): Promise<BatchDocument | null> {
  if (!ObjectId.isValid(batchId)) return null;
  const db = await getDb();
  const objId = new ObjectId(batchId);

  const existing = await db.collection<BatchDocument>("batches").findOne({ _id: objId });
  if (!existing) return null;

  if (payload.status === "open" && existing.courseId) {
    const course = await db
      .collection<CourseDocument>("courses")
      .findOne({ _id: existing.courseId });
    if (course && course.status !== "published") {
      throw new Error(
        "Only published courses can have batches open for enrolment. Publish the course first."
      );
    }
  }

  if (payload.capacity !== undefined && payload.capacity < (existing.enrolledCount ?? 0)) {
    throw new Error(
      `Capacity cannot be less than current enrolled count (${existing.enrolledCount ?? 0}).`
    );
  }

  const updateFields: Record<string, unknown> = { updatedAt: new Date() };
  if (payload.batchName !== undefined) updateFields.batchName = payload.batchName;
  if (payload.batchType !== undefined) updateFields.batchType = payload.batchType;
  if (payload.schedule !== undefined) updateFields.schedule = payload.schedule;
  if (payload.classTimings !== undefined) updateFields.classTimings = payload.classTimings;
  if (payload.timezone !== undefined) updateFields.timezone = payload.timezone;
  if (payload.startDate !== undefined) {
    updateFields.startDate = payload.startDate ? new Date(payload.startDate) : null;
  }
  if (payload.endDate !== undefined) {
    updateFields.endDate = payload.endDate ? new Date(payload.endDate) : null;
  }
  if (payload.teacherId !== undefined) {
    updateFields.teacherId =
      payload.teacherId && ObjectId.isValid(payload.teacherId)
        ? new ObjectId(payload.teacherId)
        : null;
  }
  if (payload.capacity !== undefined) updateFields.capacity = payload.capacity;
  if (payload.price !== undefined) updateFields.price = payload.price;
  if (payload.meetingLink !== undefined) updateFields.meetingLink = payload.meetingLink;
  if (payload.status !== undefined) updateFields.status = payload.status;

  const updated = await db
    .collection<BatchDocument>("batches")
    .findOneAndUpdate({ _id: objId }, { $set: updateFields }, { returnDocument: "after" });

  if (updated && (updateFields.teacherId || payload.meetingLink !== undefined)) {
    const sessionSet: Record<string, unknown> = { updatedAt: new Date() };
    if (updateFields.teacherId) sessionSet.teacherId = updateFields.teacherId;
    if (payload.meetingLink !== undefined) sessionSet.meetingUrl = payload.meetingLink || "";
    await db
      .collection("classSessions")
      .updateMany({ batchId: objId, status: "scheduled" }, { $set: sessionSet });
  }

  return updated;
}

export async function getAdminBatchDetail(batchId: string) {
  if (!ObjectId.isValid(batchId)) return null;
  const db = await getDb();
  const batchObjId = new ObjectId(batchId);

  const batch = await db.collection<BatchDocument>("batches").findOne({ _id: batchObjId });
  if (!batch) return null;

  const [course, teacher, sessions, enrollments, attendanceDocs, allTeachers] = await Promise.all([
    batch.courseId
      ? db.collection<CourseDocument>("courses").findOne({ _id: batch.courseId })
      : null,
    batch.teacherId
      ? db.collection<UserDocument>("users").findOne({ _id: batch.teacherId })
      : null,
    db
      .collection<ClassSessionDocument>("classSessions")
      .find({ batchId: batchObjId })
      .sort({ scheduledAt: 1 })
      .toArray(),
    db
      .collection<EnrollmentDocument>("enrollments")
      .find({
        batchId: batchObjId,
        $or: [{ enrollmentStatus: "active" }, { status: "active" }],
      })
      .toArray(),
    db.collection<AttendanceDocument>("attendance").find({ batchId: batchObjId }).toArray(),
    db.collection<UserDocument>("users").find({ role: "teacher", isActive: { $ne: false } }).toArray(),
  ]);

  const studentIds = enrollments.map((e) => e.studentId);
  const students = studentIds.length
    ? await db.collection<UserDocument>("users").find({ _id: { $in: studentIds } }).toArray()
    : [];
  const studentMap = new Map(students.map((s) => [s._id!.toHexString(), s]));

  const attCountBySession = new Map<string, number>();
  for (const a of attendanceDocs) {
    const key = a.sessionId.toHexString();
    attCountBySession.set(key, (attCountBySession.get(key) || 0) + 1);
  }

  const completedCount = sessions.filter((s) => s.status === "completed").length;
  const cancelledCount = sessions.filter((s) => s.status === "cancelled").length;
  const upcomingCount = sessions.filter(
    (s) => s.status === "scheduled" || s.status === "live"
  ).length;
  const totalNonCancelled = sessions.length - cancelledCount;
  const progressPercent =
    totalNonCancelled > 0 ? Math.round((completedCount / totalNonCancelled) * 100) : 0;

  return {
    batch: {
      id: batch._id!.toHexString(),
      courseId: batch.courseId ? batch.courseId.toHexString() : null,
      courseTitle: course?.title || `${batch.language} ${batch.level}`,
      courseStatus: course?.status ?? "draft",
      batchName: batch.batchName || batch.batchCode,
      batchCode: batch.batchCode,
      batchType: batch.batchType,
      language: batch.language,
      level: batch.level,
      startDate: batch.startDate ? batch.startDate.toISOString() : null,
      endDate: batch.endDate ? batch.endDate.toISOString() : null,
      schedule: batch.schedule,
      classTimings: batch.classTimings,
      timezone: batch.timezone || "IST (UTC+5:30)",
      sessionsPerWeek: batch.sessionsPerWeek ?? 0,
      defaultDurationMinutes: batch.defaultDurationMinutes ?? 60,
      weeklySchedule: batch.weeklySchedule || [],
      holidays: batch.holidays || [],
      teacherId: batch.teacherId ? batch.teacherId.toHexString() : null,
      teacher: teacher
        ? { id: teacher._id!.toHexString(), fullName: teacher.fullName, email: teacher.email }
        : null,
      capacity: batch.capacity,
      enrolledCount: batch.enrolledCount ?? enrollments.length,
      price: batch.price ?? course?.basePrice ?? null,
      meetingLink: batch.meetingLink ?? null,
      status: batch.status,
    },
    stats: {
      totalPlanned: sessions.length,
      completed: completedCount,
      upcoming: upcomingCount,
      cancelled: cancelledCount,
      enrolledStudents: enrollments.length,
      progressPercent,
    },
    sessions: sessions.map((s, idx) => ({
      id: s._id!.toHexString(),
      batchId: s.batchId.toHexString(),
      sessionNumber: s.sessionNumber ?? idx + 1,
      title: s.title,
      topic: s.topic || "",
      scheduledAt: s.scheduledAt.toISOString(),
      endTime: s.endTime
        ? s.endTime.toISOString()
        : new Date(s.scheduledAt.getTime() + s.durationMinutes * 60 * 1000).toISOString(),
      durationMinutes: s.durationMinutes,
      meetingUrl: s.meetingUrl || batch.meetingLink || "",
      status: s.status,
      attendanceStatus: s.attendanceStatus || "pending",
      attendanceCount: attCountBySession.get(s._id!.toHexString()) || 0,
    })),
    students: enrollments.map((e) => {
      const stu = studentMap.get(e.studentId.toHexString());
      return {
        studentId: e.studentId.toHexString(),
        fullName: stu?.fullName || "Student",
        email: stu?.email || "",
        phone: stu?.phone || "",
        enrolledAt: (e.enrolledAt || e.createdAt).toISOString(),
      };
    }),
    teachers: allTeachers.map((t) => ({
      id: t._id!.toHexString(),
      fullName: t.fullName,
      email: t.email,
    })),
  };
}

export async function extendBatchSchedule(params: {
  batchId: string;
  newEndDate: string;
}): Promise<{ sessionsAdded: number }> {
  if (!ObjectId.isValid(params.batchId)) throw new Error("Invalid batchId.");
  const db = await getDb();
  const batchObjId = new ObjectId(params.batchId);
  const batch = await db.collection<BatchDocument>("batches").findOne({ _id: batchObjId });
  if (!batch) throw new Error("Batch not found.");
  if (!batch.weeklySchedule || batch.weeklySchedule.length === 0) {
    throw new Error("Batch does not have a recurring weekly schedule configured.");
  }

  const nextEnd = new Date(params.newEndDate);
  if (Number.isNaN(nextEnd.getTime())) throw new Error("Invalid newEndDate.");
  if (batch.endDate && nextEnd <= batch.endDate) {
    throw new Error("New end date must be after the current batch end date.");
  }

  const existingSessions = await db
    .collection<ClassSessionDocument>("classSessions")
    .find({ batchId: batchObjId })
    .sort({ scheduledAt: 1 })
    .toArray();

  const maxSessionNum = existingSessions.reduce(
    (max, s, idx) => Math.max(max, s.sessionNumber ?? idx + 1),
    0
  );
  const existingKeys = new Set(existingSessions.map((s) => s.scheduledAt.toISOString()));

  // Start from day after current endDate (or today if no endDate)
  const baseDate = batch.endDate ? new Date(batch.endDate) : new Date();
  baseDate.setUTCDate(baseDate.getUTCDate() + 1);
  const startStr = baseDate.toISOString().slice(0, 10);
  const endStr = nextEnd.toISOString().slice(0, 10);

  const course = batch.courseId
    ? await db.collection<CourseDocument>("courses").findOne({ _id: batch.courseId })
    : null;

  const generated = generatePlannedSessions({
    startDate: startStr,
    endDate: endStr,
    weeklySchedule: batch.weeklySchedule,
    holidays: batch.holidays || [],
    timezone: batch.timezone,
    courseTitle: course?.title || batch.batchName,
    startSessionNumber: maxSessionNum + 1,
  }).filter((g) => !existingKeys.has(g.scheduledAtIso));

  await assertNoTeacherSessionConflict({
    teacherId: batch.teacherId ?? null,
    planned: generated.map((g) => ({
      scheduledAt: new Date(g.scheduledAtIso),
      durationMinutes: g.durationMinutes,
      title: g.title,
    })),
    excludeBatchId: batchObjId,
  });

  const now = new Date();
  let sessionsAdded = 0;
  if (generated.length > 0) {
    const docs: ClassSessionDocument[] = generated.map((g) => ({
      batchId: batchObjId,
      teacherId: batch.teacherId ?? new ObjectId("000000000000000000000000"),
      title: g.title,
      sessionNumber: g.sessionNumber,
      scheduledAt: new Date(g.scheduledAtIso),
      endTime: new Date(new Date(g.scheduledAtIso).getTime() + g.durationMinutes * 60 * 1000),
      durationMinutes: g.durationMinutes,
      meetingUrl: batch.meetingLink || "",
      status: "scheduled",
      attendanceStatus: "pending",
      createdAt: now,
      updatedAt: now,
    }));
    const ins = await db.collection<ClassSessionDocument>("classSessions").insertMany(docs);
    sessionsAdded = ins.insertedCount;
  }

  await db
    .collection<BatchDocument>("batches")
    .updateOne({ _id: batchObjId }, { $set: { endDate: nextEnd, updatedAt: now } });

  return { sessionsAdded };
}

export async function updateBatchRecurringSchedule(params: {
  batchId: string;
  weeklySchedule: WeeklyScheduleSlot[];
  holidays?: string[];
  applyToFutureOnly?: boolean;
  confirmWithAttendance?: boolean;
}): Promise<{
  requiresConfirmation?: boolean;
  affectedWithAttendanceCount?: number;
  updatedCount: number;
  createdCount: number;
}> {
  if (!ObjectId.isValid(params.batchId)) throw new Error("Invalid batchId.");
  const db = await getDb();
  const batchObjId = new ObjectId(params.batchId);
  const batch = await db.collection<BatchDocument>("batches").findOne({ _id: batchObjId });
  if (!batch) throw new Error("Batch not found.");

  const now = new Date();
  const cutoff = params.applyToFutureOnly !== false ? now : new Date(0);

  const [existingSessions, attendanceDocs, course] = await Promise.all([
    db
      .collection<ClassSessionDocument>("classSessions")
      .find({ batchId: batchObjId })
      .sort({ scheduledAt: 1 })
      .toArray(),
    db.collection<AttendanceDocument>("attendance").find({ batchId: batchObjId }).toArray(),
    batch.courseId
      ? db.collection<CourseDocument>("courses").findOne({ _id: batch.courseId })
      : null,
  ]);

  const sessionsWithAttendance = new Set(attendanceDocs.map((a) => a.sessionId.toHexString()));

  // Only target non-completed, non-cancelled sessions after cutoff
  const targetSessions = existingSessions.filter(
    (s) =>
      s.status === "scheduled" &&
      s.scheduledAt >= cutoff
  );
  const affectedWithAttendance = targetSessions.filter((s) =>
    sessionsWithAttendance.has(s._id!.toHexString())
  );

  if (affectedWithAttendance.length > 0 && !params.confirmWithAttendance) {
    return {
      requiresConfirmation: true,
      affectedWithAttendanceCount: affectedWithAttendance.length,
      updatedCount: 0,
      createdCount: 0,
    };
  }

  // Delete future scheduled sessions WITHOUT attendance (preserve completed, cancelled, and any with attendance)
  const removableIds = targetSessions
    .filter((s) => !sessionsWithAttendance.has(s._id!.toHexString()))
    .map((s) => s._id!);

  if (removableIds.length > 0) {
    await db
      .collection<ClassSessionDocument>("classSessions")
      .deleteMany({ _id: { $in: removableIds } });
  }

  const startStr = (
    params.applyToFutureOnly !== false && (!batch.startDate || batch.startDate < now)
      ? now
      : batch.startDate || now
  )
    .toISOString()
    .slice(0, 10);
  const endStr = (batch.endDate || new Date(now.getTime() + 60 * 86400000))
    .toISOString()
    .slice(0, 10);

  const preservedSessions = existingSessions.filter(
    (s) => !removableIds.some((r) => r.equals(s._id!))
  );
  const preservedKeys = new Set(preservedSessions.map((s) => s.scheduledAt.toISOString()));
  const maxNum = preservedSessions.reduce(
    (max, s, idx) => Math.max(max, s.sessionNumber ?? idx + 1),
    0
  );

  const generated = generatePlannedSessions({
    startDate: startStr,
    endDate: endStr,
    weeklySchedule: params.weeklySchedule,
    holidays: params.holidays ?? batch.holidays ?? [],
    timezone: batch.timezone,
    courseTitle: course?.title || batch.batchName,
    startSessionNumber: maxNum + 1,
  }).filter((g) => !preservedKeys.has(g.scheduledAtIso) && new Date(g.scheduledAtIso) >= cutoff);

  let createdCount = 0;
  if (generated.length > 0) {
    const docs: ClassSessionDocument[] = generated.map((g) => ({
      batchId: batchObjId,
      teacherId: batch.teacherId ?? new ObjectId("000000000000000000000000"),
      title: g.title,
      sessionNumber: g.sessionNumber,
      scheduledAt: new Date(g.scheduledAtIso),
      endTime: new Date(new Date(g.scheduledAtIso).getTime() + g.durationMinutes * 60 * 1000),
      durationMinutes: g.durationMinutes,
      meetingUrl: batch.meetingLink || "",
      status: "scheduled",
      attendanceStatus: "pending",
      createdAt: now,
      updatedAt: now,
    }));
    const ins = await db.collection<ClassSessionDocument>("classSessions").insertMany(docs);
    createdCount = ins.insertedCount;
  }

  await db.collection<BatchDocument>("batches").updateOne(
    { _id: batchObjId },
    {
      $set: {
        weeklySchedule: params.weeklySchedule,
        sessionsPerWeek: params.weeklySchedule.length,
        ...(params.holidays !== undefined ? { holidays: params.holidays } : {}),
        updatedAt: now,
      },
    }
  );

  return {
    updatedCount: removableIds.length,
    createdCount,
  };
}
