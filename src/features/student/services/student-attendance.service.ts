import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AttendanceDocument, AttendanceStatus } from "@/models/attendance";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
import type { UserDocument } from "@/models/user";
import { getStudentEnrollments } from "@/features/enrollments/services/enrollment.service";
import type {
  StudentAttendancePayload,
  StudentAttendanceRecordDTO,
  StudentAttendanceSummaryDTO,
  StudentBatchAttendanceDTO,
} from "../types/student.types";

function computeRate(
  presentCount: number,
  lateCount: number,
  excusedCount: number,
  total: number
): number | null {
  if (total <= 0) return null;
  return Math.round(((presentCount + lateCount + excusedCount) / total) * 100);
}

function accumulateStatus(
  counts: {
    presentCount: number;
    lateCount: number;
    excusedCount: number;
    absentCount: number;
  },
  status: AttendanceStatus
) {
  if (status === "present") counts.presentCount += 1;
  else if (status === "late") counts.lateCount += 1;
  else if (status === "excused") counts.excusedCount += 1;
  else if (status === "absent") counts.absentCount += 1;
}

export async function getStudentAttendanceSummary(
  studentId: ObjectId
): Promise<StudentAttendanceSummaryDTO> {
  const db = await getDb();
  const docs = await db
    .collection<AttendanceDocument>("attendance")
    .find({ studentId }, { projection: { status: 1, sessionId: 1 } })
    .toArray();

  const sessionIds = Array.from(
    new Set(docs.map((d) => d.sessionId.toHexString()))
  ).map((id) => new ObjectId(id));

  const validSessions = sessionIds.length
    ? await db
        .collection<ClassSessionDocument>("classSessions")
        .find(
          { _id: { $in: sessionIds }, status: { $ne: "cancelled" } },
          { projection: { _id: 1 } }
        )
        .toArray()
    : [];
  const validSessionSet = new Set(validSessions.map((s) => s._id!.toHexString()));

  const counts = {
    presentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    absentCount: 0,
  };
  let totalMarkedSessions = 0;
  for (const doc of docs) {
    if (!validSessionSet.has(doc.sessionId.toHexString())) continue;
    totalMarkedSessions += 1;
    accumulateStatus(counts, doc.status);
  }

  return {
    totalMarkedSessions,
    ...counts,
    attendanceRate: computeRate(
      counts.presentCount,
      counts.lateCount,
      counts.excusedCount,
      totalMarkedSessions
    ),
  };
}

export async function getStudentAttendance(
  studentId: ObjectId
): Promise<StudentAttendancePayload> {
  const db = await getDb();

  const [attendanceDocs, enrollments] = await Promise.all([
    db
      .collection<AttendanceDocument>("attendance")
      .find({ studentId })
      .sort({ submittedAt: -1 })
      .toArray(),
    getStudentEnrollments(studentId),
  ]);

  const allEnrollments = [...enrollments.active, ...enrollments.history];

  const sessionIds = Array.from(
    new Set(attendanceDocs.map((a) => a.sessionId.toHexString()))
  ).map((id) => new ObjectId(id));

  const batchIds = Array.from(
    new Set([
      ...attendanceDocs.map((a) => a.batchId.toHexString()),
      ...allEnrollments.map((e) => e.batchId).filter((id) => ObjectId.isValid(id)),
    ])
  ).map((id) => new ObjectId(id));

  const teacherIds = Array.from(
    new Set(attendanceDocs.map((a) => a.teacherId.toHexString()))
  ).map((id) => new ObjectId(id));

  const [sessions, batches, teachers] = await Promise.all([
    sessionIds.length
      ? db
          .collection<ClassSessionDocument>("classSessions")
          .find({ _id: { $in: sessionIds } })
          .toArray()
      : [],
    batchIds.length
      ? db
          .collection<BatchDocument>("batches")
          .find({ _id: { $in: batchIds } })
          .toArray()
      : [],
    teacherIds.length
      ? db
          .collection<UserDocument>("users")
          .find({ _id: { $in: teacherIds } })
          .toArray()
      : [],
  ]);

  const courseIds = Array.from(
    new Set(
      batches
        .map((b) => b.courseId?.toHexString())
        .filter((id): id is string => Boolean(id))
    )
  ).map((id) => new ObjectId(id));

  const courses = courseIds.length
    ? await db
        .collection<CourseDocument>("courses")
        .find({ _id: { $in: courseIds } })
        .toArray()
    : [];

  const sessionMap = new Map(sessions.map((s) => [s._id!.toHexString(), s]));
  const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
  const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));
  const teacherMap = new Map(teachers.map((t) => [t._id!.toHexString(), t]));

  const summaryCounts = {
    presentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    absentCount: 0,
  };

  const batchStatsMap = new Map<
    string,
    {
      batchId: string;
      batchName: string;
      batchCode: string;
      courseTitle: string;
      totalMarkedSessions: number;
      presentCount: number;
      lateCount: number;
      excusedCount: number;
      absentCount: number;
    }
  >();

  for (const enr of allEnrollments) {
    if (!enr.batchId) continue;
    const batch = batchMap.get(enr.batchId);
    const course = batch?.courseId ? courseMap.get(batch.courseId.toHexString()) : undefined;
    batchStatsMap.set(enr.batchId, {
      batchId: enr.batchId,
      batchName: enr.batch?.batchName || batch?.batchName || "Batch",
      batchCode: enr.batch?.batchCode || batch?.batchCode || "",
      courseTitle: enr.course?.title || course?.title || "Course",
      totalMarkedSessions: 0,
      presentCount: 0,
      lateCount: 0,
      excusedCount: 0,
      absentCount: 0,
    });
  }

  const activeAttendanceDocs = attendanceDocs.filter((doc) => {
    const sess = sessionMap.get(doc.sessionId.toHexString());
    return !sess || sess.status !== "cancelled";
  });

  const records: StudentAttendanceRecordDTO[] = activeAttendanceDocs.map((doc) => {
    accumulateStatus(summaryCounts, doc.status);

    const bKey = doc.batchId.toHexString();
    const sKey = doc.sessionId.toHexString();
    const tKey = doc.teacherId.toHexString();

    const batch = batchMap.get(bKey);
    const session = sessionMap.get(sKey);
    const course = batch?.courseId ? courseMap.get(batch.courseId.toHexString()) : undefined;
    const teacher = teacherMap.get(tKey);

    const batchName = batch?.batchName || "Batch";
    const batchCode = batch?.batchCode || "";
    const courseTitle = course?.title || batchName;

    let batchEntry = batchStatsMap.get(bKey);
    if (!batchEntry) {
      batchEntry = {
        batchId: bKey,
        batchName,
        batchCode,
        courseTitle,
        totalMarkedSessions: 0,
        presentCount: 0,
        lateCount: 0,
        excusedCount: 0,
        absentCount: 0,
      };
      batchStatsMap.set(bKey, batchEntry);
    }

    batchEntry.totalMarkedSessions += 1;
    accumulateStatus(batchEntry, doc.status);

    return {
      id: doc._id!.toHexString(),
      sessionId: sKey,
      sessionTitle: session?.title || "Class Session",
      topic: session?.topic,
      scheduledAt: (session?.scheduledAt ?? doc.markedAt).toISOString(),
      durationMinutes: session?.durationMinutes ?? 60,
      batchId: bKey,
      batchName,
      batchCode,
      courseTitle,
      teacherName: teacher?.fullName || "Instructor",
      status: doc.status,
      remarks: doc.remarks,
      markedAt: doc.markedAt.toISOString(),
      submittedAt: doc.submittedAt.toISOString(),
    };
  });

  records.sort(
    (a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
  );

  const totalMarkedSessions = activeAttendanceDocs.length;
  const summary: StudentAttendanceSummaryDTO = {
    totalMarkedSessions,
    ...summaryCounts,
    attendanceRate: computeRate(
      summaryCounts.presentCount,
      summaryCounts.lateCount,
      summaryCounts.excusedCount,
      totalMarkedSessions
    ),
  };

  const batchesBreakdown: StudentBatchAttendanceDTO[] = Array.from(
    batchStatsMap.values()
  ).map((b) => ({
    ...b,
    attendanceRate: computeRate(
      b.presentCount,
      b.lateCount,
      b.excusedCount,
      b.totalMarkedSessions
    ),
  }));

  return {
    summary,
    batches: batchesBreakdown,
    records,
  };
}
