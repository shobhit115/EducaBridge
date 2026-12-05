import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
import type { TeacherSessionDTO } from "../types/teacher.types";

export async function getTeacherSchedule(teacherId: ObjectId): Promise<{
  sessions: TeacherSessionDTO[];
  batches: { id: string; name: string }[];
}> {
  const db = await getDb();
  const batches = await db
    .collection<BatchDocument>("batches")
    .find({ teacherId })
    .toArray();

  if (batches.length === 0) {
    return { sessions: [], batches: [] };
  }

  const batchIds = batches.map((b) => b._id!);
  const courseIds = batches.map((b) => b.courseId).filter((id): id is ObjectId => Boolean(id));

  const [courses, sessionsRaw] = await Promise.all([
    courseIds.length
      ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray()
      : [],
    db
      .collection<ClassSessionDocument>("classSessions")
      .find({ batchId: { $in: batchIds } })
      .sort({ scheduledAt: 1 })
      .toArray(),
  ]);

  const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
  const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));

  const sessions: TeacherSessionDTO[] = sessionsRaw.map((s) => {
    const b = batchMap.get(s.batchId.toHexString());
    const c = b?.courseId ? courseMap.get(b.courseId.toHexString()) : undefined;
    const ended =
      s.status === "completed" ||
      Date.now() >= s.scheduledAt.getTime() + s.durationMinutes * 60 * 1000;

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
      enrolledCount: b?.enrolledCount ?? 0,
      attendanceStatus: s.attendanceStatus === "submitted" ? "submitted" : "pending",
      attendanceSubmittedAt: s.attendanceSubmittedAt ? s.attendanceSubmittedAt.toISOString() : null,
      isEnded: ended,
    };
  });

  return {
    sessions,
    batches: batches.map((b) => ({
      id: b._id!.toHexString(),
      name: b.batchName || b.batchCode || b.code || "Batch",
    })),
  };
}
