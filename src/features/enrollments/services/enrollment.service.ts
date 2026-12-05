import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";
import type { EnrollmentDocument, EnrollmentStatus } from "@/models/enrollment";
import type { UserDocument } from "@/models/user";
import type { StudentEnrollmentDTO } from "../types/enrollment.types";

function resolveStatus(doc: EnrollmentDocument): EnrollmentStatus {
  if (doc.enrollmentStatus) return doc.enrollmentStatus;
  if (doc.status === "active" || doc.status === "completed" || doc.status === "cancelled") {
    return doc.status;
  }
  return "active";
}

export async function getStudentEnrollments(studentId: ObjectId): Promise<{
  active: StudentEnrollmentDTO[];
  history: StudentEnrollmentDTO[];
}> {
  const db = await getDb();
  const enrollments = await db
    .collection<EnrollmentDocument>("enrollments")
    .find({ studentId })
    .sort({ enrolledAt: -1 })
    .toArray();

  if (enrollments.length === 0) {
    return { active: [], history: [] };
  }

  const batchIds = enrollments.map((e) => e.batchId);
  const batches = await db
    .collection<BatchDocument>("batches")
    .find({ _id: { $in: batchIds } })
    .toArray();
  const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));

  const courseIds = [
    ...enrollments.map((e) => e.courseId).filter((id): id is ObjectId => Boolean(id)),
    ...batches.map((b) => b.courseId).filter((id): id is ObjectId => Boolean(id)),
  ];
  const courses = courseIds.length
    ? await db
        .collection<CourseDocument>("courses")
        .find({ _id: { $in: courseIds } })
        .toArray()
    : [];
  const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));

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

  const active: StudentEnrollmentDTO[] = [];
  const history: StudentEnrollmentDTO[] = [];

  for (const e of enrollments) {
    const status = resolveStatus(e);
    if (status === "pending") {
      // Pending checkout/payment must NEVER grant course access or appear as active
      continue;
    }

    const batch = batchMap.get(e.batchId.toHexString());
    const resolvedCourseId = e.courseId ?? batch?.courseId ?? null;
    const course = resolvedCourseId ? courseMap.get(resolvedCourseId.toHexString()) : undefined;
    const teacher = batch?.teacherId ? teacherMap.get(batch.teacherId.toHexString()) : undefined;

    const dto: StudentEnrollmentDTO = {
      id: e._id!.toHexString(),
      studentId: e.studentId.toHexString(),
      courseId: resolvedCourseId ? resolvedCourseId.toHexString() : null,
      batchId: e.batchId.toHexString(),
      paymentId: e.paymentId ? e.paymentId.toHexString() : null,
      enrollmentStatus: status,
      enrolledAt: e.enrolledAt.toISOString(),
      accessStartDate: e.accessStartDate ? e.accessStartDate.toISOString() : null,
      accessEndDate: e.accessEndDate ? e.accessEndDate.toISOString() : null,
      progressPercent: e.progressPercent ?? 0,
      course: course
        ? {
            id: course._id!.toHexString(),
            title: course.title,
            slug: course.slug,
            shortDescription: course.shortDescription,
            language: course.language,
            courseType: course.courseType,
            level: course.level,
            thumbnail: course.thumbnail,
            courseDuration: course.courseDuration,
            durationUnit: course.durationUnit,
            classesPerWeek: course.classesPerWeek,
            classDuration: course.classDuration,
          }
        : null,
      batch: batch
        ? {
            id: batch._id!.toHexString(),
            batchName: batch.batchName || batch.batchCode || batch.code || "Cohort",
            batchCode: batch.batchCode || batch.code || "",
            batchType: batch.batchType || "weekday",
            schedule: batch.schedule,
            classTimings: batch.classTimings || batch.schedule,
            timezone: batch.timezone || "IST (UTC+5:30)",
            startDate: batch.startDate ? batch.startDate.toISOString() : null,
            endDate: batch.endDate ? batch.endDate.toISOString() : null,
            status: batch.status,
            meetingLink: status === "active" ? (batch.meetingLink ?? null) : null,
            teacher: teacher
              ? {
                  id: teacher._id!.toHexString(),
                  fullName: teacher.fullName,
                  email: teacher.email,
                }
              : null,
          }
        : null,
    };

    if (status === "active") {
      active.push(dto);
    } else {
      history.push(dto);
    }
  }

  return { active, history };
}

export async function getStudentEnrolledCourseById(
  studentId: ObjectId,
  enrollmentId: string
): Promise<StudentEnrollmentDTO | null> {
  if (!ObjectId.isValid(enrollmentId)) return null;
  const { active, history } = await getStudentEnrollments(studentId);
  return (
    active.find((e) => e.id === enrollmentId) ||
    history.find((e) => e.id === enrollmentId) ||
    null
  );
}

/**
 * Atomically reserves a seat in the batch and creates/activates the student's enrollment.
 * Prevents overselling under concurrent purchases via `$expr: { $lt: ["$enrolledCount", "$capacity"] }`.
 */
export async function activateEnrollmentForVerifiedPayment(params: {
  studentId: ObjectId;
  courseId: ObjectId;
  batchId: ObjectId;
  paymentId: ObjectId;
}): Promise<{ created: boolean; enrollmentId: string }> {
  const db = await getDb();
  const enrollments = db.collection<EnrollmentDocument>("enrollments");
  const batches = db.collection<BatchDocument>("batches");

  const existing = await enrollments.findOne({
    studentId: params.studentId,
    batchId: params.batchId,
  });

  if (existing && resolveStatus(existing) === "active") {
    return { created: false, enrollmentId: existing._id!.toHexString() };
  }

  // Atomic seat reservation: only increment if enrolledCount < capacity and batch is open
  const updatedBatch = await batches.findOneAndUpdate(
    {
      _id: params.batchId,
      courseId: params.courseId,
      status: { $in: ["open", "upcoming"] },
      $expr: { $lt: ["$enrolledCount", "$capacity"] },
    },
    {
      $inc: { enrolledCount: 1 },
      $set: { updatedAt: new Date() },
    },
    { returnDocument: "after" }
  );

  if (!updatedBatch) {
    throw new Error("Selected batch is full or closed for enrollment.");
  }

  if ((updatedBatch.enrolledCount ?? 0) >= (updatedBatch.capacity ?? 15)) {
    await batches.updateOne(
      { _id: params.batchId },
      { $set: { status: "full", updatedAt: new Date() } }
    );
  }

  const now = new Date();
  const result = await enrollments.findOneAndUpdate(
    { studentId: params.studentId, batchId: params.batchId },
    {
      $set: {
        courseId: params.courseId,
        paymentId: params.paymentId,
        enrollmentStatus: "active",
        status: "active",
        enrolledAt: now,
        accessStartDate: updatedBatch.startDate ?? now,
        accessEndDate: updatedBatch.endDate ?? null,
        updatedAt: now,
      },
      $setOnInsert: {
        studentId: params.studentId,
        batchId: params.batchId,
        progressPercent: 0,
        createdAt: now,
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  return {
    created: true,
    enrollmentId: result!._id!.toHexString(),
  };
}
