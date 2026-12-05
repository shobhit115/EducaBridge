import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { UserDocument } from "@/models/user";

export async function enrollStudentInBatch(
  batchId: string,
  studentId: string,
  paymentId?: ObjectId | null
): Promise<{ success: true } | { success: false; error: string; status: number }> {
  if (!ObjectId.isValid(batchId) || !ObjectId.isValid(studentId)) {
    return { success: false, error: "Invalid batchId or studentId.", status: 400 };
  }

  const db = await getDb();
  const batchObjId = new ObjectId(batchId);
  const studentObjId = new ObjectId(studentId);

  const batch = await db.collection<BatchDocument>("batches").findOne({ _id: batchObjId });
  if (!batch) {
    return { success: false, error: "Batch not found.", status: 404 };
  }

  const existing = await db.collection<EnrollmentDocument>("enrollments").findOne({
    batchId: batchObjId,
    studentId: studentObjId,
  });

  if (existing && existing.status === "active") {
    return { success: false, error: "Student is already enrolled in this batch.", status: 409 };
  }

  const activeCount = await db.collection<EnrollmentDocument>("enrollments").countDocuments({
    batchId: batchObjId,
    status: { $in: ["active", "completed"] },
  });

  const capacity = batch.capacity ?? 15;
  if (activeCount >= capacity) {
    return {
      success: false,
      error: `Batch ${batch.batchCode || batch.code || ""} is full (max ${capacity}).`,
      status: 409,
    };
  }

  const now = new Date();
  await db.collection<EnrollmentDocument>("enrollments").updateOne(
    { batchId: batchObjId, studentId: studentObjId },
    {
      $set: {
        courseId: batch.courseId ?? null,
        enrollmentStatus: "active",
        status: "active",
        paymentId: paymentId ?? null,
        enrolledAt: now,
        updatedAt: now,
      },
      $setOnInsert: {
        batchId: batchObjId,
        studentId: studentObjId,
        createdAt: now,
      },
    },
    { upsert: true }
  );

  await db.collection<BatchDocument>("batches").updateOne(
    { _id: batchObjId },
    { $set: { enrolledCount: activeCount + 1, updatedAt: now } }
  );

  return { success: true };
}

export async function removeStudentFromBatch(
  batchId: string,
  studentId: string
): Promise<boolean> {
  if (!ObjectId.isValid(batchId) || !ObjectId.isValid(studentId)) return false;
  const db = await getDb();
  const res = await db.collection<EnrollmentDocument>("enrollments").deleteOne({
    batchId: new ObjectId(batchId),
    studentId: new ObjectId(studentId),
  });
  return res.deletedCount > 0;
}

export async function listStudentsInBatch(batchId: string) {
  if (!ObjectId.isValid(batchId)) return [];
  const db = await getDb();
  const enrollments = await db
    .collection<EnrollmentDocument>("enrollments")
    .find({ batchId: new ObjectId(batchId), status: { $in: ["active", "completed"] } })
    .sort({ enrolledAt: 1 })
    .toArray();

  if (enrollments.length === 0) return [];

  const studentIds = enrollments.map((e) => e.studentId);
  const students = await db
    .collection<UserDocument>("users")
    .find({ _id: { $in: studentIds } })
    .toArray();

  const studentMap = new Map(students.map((s) => [s._id!.toHexString(), s]));

  return enrollments
    .map((e) => {
      const s = studentMap.get(e.studentId.toHexString());
      if (!s) return null;
      return {
        student_id: s._id!.toHexString(),
        enrolled_at: e.enrolledAt.toISOString(),
        student: {
          id: s._id!.toHexString(),
          full_name: s.fullName,
          email: s.email,
          phone: s.phone ?? "",
          preferred_language: s.preferredLanguage,
        },
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export async function getStudentPrimaryBatch(studentObjId: ObjectId) {
  const db = await getDb();
  const enrollment = await db
    .collection<EnrollmentDocument>("enrollments")
    .findOne(
      { studentId: studentObjId, status: { $in: ["active", "completed"] } },
      { sort: { enrolledAt: -1 } }
    );

  if (!enrollment) return null;

  const batch = await db.collection<BatchDocument>("batches").findOne({
    _id: enrollment.batchId,
  });
  if (!batch) return null;

  let teacher: { id: string; full_name: string; email: string; phone?: string } | null = null;
  if (batch.teacherId) {
    const tDoc = await db.collection<UserDocument>("users").findOne({ _id: batch.teacherId });
    if (tDoc) {
      teacher = {
        id: tDoc._id!.toHexString(),
        full_name: tDoc.fullName,
        email: tDoc.email,
        phone: tDoc.phone,
      };
    }
  }

  const cohortCount = await db.collection<EnrollmentDocument>("enrollments").countDocuments({
    batchId: batch._id!,
    status: { $in: ["active", "completed"] },
  });

  return {
    batch: {
      id: batch._id!.toHexString(),
      code: batch.batchCode || batch.code || "",
      language: batch.language,
      level: batch.level,
      schedule: batch.schedule,
      max_students: batch.capacity ?? 15,
      meeting_link: batch.meetingLink ?? undefined,
      status: batch.status,
      teacher,
      enrolled_at: enrollment.enrolledAt.toISOString(),
    },
    cohortCount,
  };
}
