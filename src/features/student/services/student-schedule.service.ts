import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AttendanceDocument } from "@/models/attendance";
import type { ClassSessionDocument } from "@/models/classSession";
import type { UserDocument } from "@/models/user";
import { getStudentEnrollments } from "@/features/enrollments/services/enrollment.service";
import type { StudentClassSessionDTO } from "../types/student.types";

export async function getStudentSchedule(studentId: ObjectId): Promise<{
  sessions: StudentClassSessionDTO[];
  courses: { id: string; title: string }[];
  batches: { id: string; name: string }[];
}> {
  const { active } = await getStudentEnrollments(studentId);
  if (active.length === 0) {
    return { sessions: [], courses: [], batches: [] };
  }

  const batchIds = active
    .map((e) => e.batchId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  const db = await getDb();
  const [sessionsRaw, attendanceRaw] = await Promise.all([
    db
      .collection<ClassSessionDocument>("classSessions")
      .find({ batchId: { $in: batchIds } })
      .sort({ scheduledAt: 1 })
      .toArray(),
    db
      .collection<AttendanceDocument>("attendance")
      .find({ studentId, batchId: { $in: batchIds } })
      .toArray(),
  ]);

  const attendanceBySession = new Map(
    attendanceRaw.map((a) => [a.sessionId.toHexString(), a])
  );

  const teacherIds = Array.from(
    new Set(sessionsRaw.map((s) => s.teacherId.toHexString()))
  ).map((id) => new ObjectId(id));

  const teachers = teacherIds.length
    ? await db
        .collection<UserDocument>("users")
        .find({ _id: { $in: teacherIds } })
        .toArray()
    : [];
  const teacherMap = new Map(teachers.map((t) => [t._id!.toHexString(), t]));
  const enrollmentByBatch = new Map(active.map((e) => [e.batchId, e]));

  // Deduplicate by session ID
  const seenIds = new Set<string>();
  const sessions: StudentClassSessionDTO[] = [];

  for (const s of sessionsRaw) {
    const id = s._id!.toHexString();
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const enr = enrollmentByBatch.get(s.batchId.toHexString());
    const teacher = teacherMap.get(s.teacherId.toHexString());
    const att = attendanceBySession.get(id);

    sessions.push({
      id,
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
      meetingUrl:
        s.status === "cancelled"
          ? null
          : s.meetingUrl || enr?.batch?.meetingLink || null,
      attendanceStatus:
        s.status === "cancelled" ? undefined : att?.status ?? "not_marked",
      attendanceRemarks: s.status === "cancelled" ? undefined : att?.remarks,
    });
  }

  const courseMap = new Map<string, string>();
  const batchList: { id: string; name: string }[] = [];
  for (const e of active) {
    if (e.course?.id && e.course?.title) {
      courseMap.set(e.course.id, e.course.title);
    }
    if (e.batch) {
      batchList.push({ id: e.batch.id, name: e.batch.batchName });
    }
  }

  return {
    sessions,
    courses: Array.from(courseMap.entries()).map(([id, title]) => ({ id, title })),
    batches: batchList,
  };
}
