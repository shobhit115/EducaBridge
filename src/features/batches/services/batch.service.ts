import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";
import type { UserDocument } from "@/models/user";
import type { BatchDTO } from "../types/batch.types";
import type { BatchPayload } from "../schemas/batch.schema";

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

export async function createCourseBatch(payload: BatchPayload): Promise<BatchDTO> {
  if (!ObjectId.isValid(payload.courseId)) {
    throw new Error("Invalid courseId.");
  }

  const db = await getDb();
  const courseObjId = new ObjectId(payload.courseId);
  const course = await db.collection<CourseDocument>("courses").findOne({ _id: courseObjId });
  if (!course) {
    throw new Error("Course not found.");
  }

  const batchCode =
    payload.batchCode ||
    `${course.language.slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  const existingCode = await db
    .collection<BatchDocument>("batches")
    .findOne({ batchCode });
  if (existingCode) {
    throw new Error(`Batch code "${batchCode}" already exists.`);
  }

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
    teacherId:
      payload.teacherId && ObjectId.isValid(payload.teacherId)
        ? new ObjectId(payload.teacherId)
        : null,
    capacity: payload.capacity,
    enrolledCount: 0,
    price: payload.price ?? null,
    meetingLink: payload.meetingLink ?? null,
    status: payload.status,
    createdAt: now,
    updatedAt: now,
  };

  const res = await db.collection<BatchDocument>("batches").insertOne(doc);
  return {
    id: res.insertedId.toHexString(),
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

  return db
    .collection<BatchDocument>("batches")
    .findOneAndUpdate({ _id: objId }, { $set: updateFields }, { returnDocument: "after" });
}
