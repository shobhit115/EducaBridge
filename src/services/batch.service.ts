import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument, BatchStatus } from "@/models/batch";
import type { UserDocument } from "@/models/user";
import type { EnrollmentDocument } from "@/models/enrollment";

export interface BatchWithDetails {
  id: string;
  code: string;
  language: string;
  level: string;
  teacher_id: string | null;
  teacher: { id: string; full_name: string; email: string } | null;
  schedule: string;
  max_students: number;
  meeting_link: string | null;
  status: BatchStatus;
  batch_students: { count: number }[];
  created_at: string;
}

export async function createBatch(params: {
  language: string;
  level: string;
  courseId?: string | null;
  teacherId?: string | null;
  schedule?: string;
  maxStudents?: number;
  meetingLink?: string | null;
}): Promise<BatchDocument> {
  const db = await getDb();
  const now = new Date();
  const code = `${params.language.slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  const doc: BatchDocument = {
    batchName: `${params.language.trim()} ${params.level.trim()} (${code})`,
    batchCode: code,
    code,
    batchType: "weekday",
    courseId: params.courseId && ObjectId.isValid(params.courseId) ? new ObjectId(params.courseId) : null,
    language: params.language.trim(),
    level: params.level.trim(),
    teacherId: params.teacherId && ObjectId.isValid(params.teacherId) ? new ObjectId(params.teacherId) : null,
    schedule: params.schedule?.trim() || "Mon–Fri, TBD",
    classTimings: params.schedule?.trim() || "Mon–Fri, TBD",
    timezone: "IST (UTC+5:30)",
    capacity: Number(params.maxStudents) || 15,
    enrolledCount: 0,
    meetingLink: params.meetingLink?.trim() || null,
    status: "upcoming",
    createdAt: now,
    updatedAt: now,
  };

  const result = await db.collection<BatchDocument>("batches").insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

export async function listBatchesWithDetails(teacherObjectId?: ObjectId): Promise<BatchWithDetails[]> {
  const db = await getDb();
  const filter = teacherObjectId ? { teacherId: teacherObjectId } : {};
  const batches = await db
    .collection<BatchDocument>("batches")
    .find(filter)
    .sort({ createdAt: -1 })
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

  const batchIds = batches.map((b) => b._id!);
  const enrollmentCounts = await db
    .collection<EnrollmentDocument>("enrollments")
    .aggregate<{ _id: ObjectId; count: number }>([
      { $match: { batchId: { $in: batchIds }, status: { $in: ["active", "completed"] } } },
      { $group: { _id: "$batchId", count: { $sum: 1 } } },
    ])
    .toArray();

  const countMap = new Map(enrollmentCounts.map((c) => [c._id.toHexString(), c.count]));

  return batches.map((b) => {
    const idStr = b._id!.toHexString();
    const teacher = b.teacherId ? teacherMap.get(b.teacherId.toHexString()) : undefined;
    return {
      id: idStr,
      code: b.batchCode || b.code || "",
      language: b.language,
      level: b.level,
      teacher_id: b.teacherId ? b.teacherId.toHexString() : null,
      teacher: teacher
        ? {
            id: teacher._id!.toHexString(),
            full_name: teacher.fullName,
            email: teacher.email,
          }
        : null,
      schedule: b.schedule,
      max_students: b.capacity ?? 15,
      meeting_link: b.meetingLink ?? null,
      status: b.status,
      batch_students: [{ count: countMap.get(idStr) ?? 0 }],
      created_at: b.createdAt.toISOString(),
    };
  });
}

export async function getBatchById(batchId: string): Promise<BatchDocument | null> {
  if (!ObjectId.isValid(batchId)) return null;
  const db = await getDb();
  return db.collection<BatchDocument>("batches").findOne({ _id: new ObjectId(batchId) });
}
