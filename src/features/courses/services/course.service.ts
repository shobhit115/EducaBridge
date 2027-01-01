import { ObjectId, type Filter } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { CourseDocument, CourseStatus } from "@/models/course";
import type { BatchDocument } from "@/models/batch";
import type { EnrollmentDocument } from "@/models/enrollment";
import type { PaymentDocument } from "@/models/payment";
import type { CourseDTO, CourseFilterParams } from "../types/course.types";
import type { CourseFormPayload } from "../schemas/course.schema";

export function toCourseDTO(
  doc: CourseDocument,
  counts?: { batchCount?: number; openBatchCount?: number }
): CourseDTO {
  return {
    id: doc._id!.toHexString(),
    title: doc.title,
    slug: doc.slug,
    shortDescription: doc.shortDescription,
    description: doc.description,
    language: doc.language,
    courseType: doc.courseType,
    level: doc.level,
    examType: doc.examType,
    thumbnail: doc.thumbnail,
    learningOutcomes: doc.learningOutcomes ?? [],
    syllabus: doc.syllabus ?? [],
    prerequisites: doc.prerequisites,
    targetAudience: doc.targetAudience,
    courseDuration: doc.courseDuration,
    durationUnit: doc.durationUnit,
    classesPerWeek: doc.classesPerWeek,
    classDuration: doc.classDuration,
    learningMaterials: doc.learningMaterials ?? [],
    basePrice: doc.basePrice,
    currency: doc.currency ?? "INR",
    registrationFee: doc.registrationFee,
    isFeatured: Boolean(doc.isFeatured),
    status: doc.status,
    createdBy: doc.createdBy,
    batchCount: counts?.batchCount,
    openBatchCount: counts?.openBatchCount,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function createCourseRecord(
  payload: CourseFormPayload,
  createdBy: string
): Promise<CourseDTO> {
  const db = await getDb();
  const courses = db.collection<CourseDocument>("courses");

  const existing = await courses.findOne({ slug: payload.slug });
  if (existing) {
    throw new Error(`A course with slug "${payload.slug}" already exists. Please choose a different title or slug.`);
  }

  const now = new Date();
  const doc: CourseDocument = {
    title: payload.title,
    slug: payload.slug!,
    shortDescription: payload.shortDescription,
    description: payload.description,
    language: payload.language,
    courseType: payload.courseType,
    level: payload.level,
    examType: payload.examType,
    thumbnail: payload.thumbnail,
    learningOutcomes: payload.learningOutcomes ?? [],
    syllabus: payload.syllabus ?? [],
    prerequisites: payload.prerequisites,
    targetAudience: payload.targetAudience,
    courseDuration: payload.courseDuration,
    durationUnit: payload.durationUnit,
    classesPerWeek: payload.classesPerWeek,
    classDuration: payload.classDuration,
    learningMaterials: payload.learningMaterials ?? [],
    basePrice: payload.basePrice,
    currency: "INR",
    registrationFee: payload.registrationFee,
    isFeatured: Boolean(payload.isFeatured),
    status: payload.status ?? "draft",
    createdBy,
    createdAt: now,
    updatedAt: now,
  };

  const res = await courses.insertOne(doc);
  return toCourseDTO({ ...doc, _id: res.insertedId }, { batchCount: 0, openBatchCount: 0 });
}

export async function updateCourseRecord(
  id: string,
  payload: CourseFormPayload
): Promise<CourseDTO | null> {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  const courses = db.collection<CourseDocument>("courses");
  const objId = new ObjectId(id);

  if (payload.slug) {
    const conflict = await courses.findOne({ slug: payload.slug, _id: { $ne: objId } });
    if (conflict) {
      throw new Error(`Another course already uses slug "${payload.slug}".`);
    }
  }

  const setFields: Partial<CourseDocument> = {
    title: payload.title,
    slug: payload.slug,
    shortDescription: payload.shortDescription,
    description: payload.description,
    language: payload.language,
    courseType: payload.courseType,
    level: payload.level,
    prerequisites: payload.prerequisites,
    targetAudience: payload.targetAudience,
    courseDuration: payload.courseDuration,
    durationUnit: payload.durationUnit,
    classesPerWeek: payload.classesPerWeek,
    classDuration: payload.classDuration,
    basePrice: payload.basePrice,
    registrationFee: payload.registrationFee,
    isFeatured: Boolean(payload.isFeatured),
    status: payload.status ?? "draft",
    updatedAt: new Date(),
  };

  const unsetFields: Record<string, ""> = {};

  if (payload.courseType === "Exam Preparation" && payload.examType) {
    setFields.examType = payload.examType;
  } else {
    unsetFields.examType = "";
  }

  // Preserve legacy optional fields when omitted from the simplified wizard
  if (payload.thumbnail !== undefined) {
    setFields.thumbnail = payload.thumbnail;
  }
  if (payload.learningOutcomes !== undefined) {
    setFields.learningOutcomes = payload.learningOutcomes;
  }
  if (payload.syllabus !== undefined) {
    setFields.syllabus = payload.syllabus;
  }
  if (payload.learningMaterials !== undefined) {
    setFields.learningMaterials = payload.learningMaterials;
  }

  const updateDoc: {
    $set: Partial<CourseDocument>;
    $unset?: Record<string, "">;
  } = { $set: setFields };
  if (Object.keys(unsetFields).length > 0) {
    updateDoc.$unset = unsetFields;
  }

  const updated = await courses.findOneAndUpdate(
    { _id: objId },
    updateDoc,
    { returnDocument: "after" }
  );

  // Never keep open batches under an unpublished/archived course
  if (updated && updated.status !== "published") {
    await db
      .collection<BatchDocument>("batches")
      .updateMany(
        { courseId: objId, status: "open" },
        { $set: { status: "upcoming", updatedAt: new Date() } }
      );
  }

  return updated ? toCourseDTO(updated) : null;
}

export async function updateCourseStatus(
  id: string,
  status: CourseStatus
): Promise<CourseDTO | null> {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  const updated = await db.collection<CourseDocument>("courses").findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (updated && status !== "published") {
    await db
      .collection<BatchDocument>("batches")
      .updateMany(
        { courseId: updated._id, status: "open" },
        { $set: { status: "upcoming", updatedAt: new Date() } }
      );
  }
  return updated ? toCourseDTO(updated) : null;
}

export async function archiveOrDeleteCourse(
  id: string
): Promise<{ action: "archived" | "deleted"; course: CourseDTO } | null> {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  const objId = new ObjectId(id);

  const [enrollmentCount, paymentCount, batchCount] = await Promise.all([
    db.collection<EnrollmentDocument>("enrollments").countDocuments({ courseId: objId }),
    db.collection<PaymentDocument>("payments").countDocuments({ courseId: objId }),
    db.collection<BatchDocument>("batches").countDocuments({ courseId: objId }),
  ]);

  if (enrollmentCount > 0 || paymentCount > 0 || batchCount > 0) {
    const archived = await updateCourseStatus(id, "archived");
    return archived ? { action: "archived", course: archived } : null;
  }

  const deleted = await db
    .collection<CourseDocument>("courses")
    .findOneAndDelete({ _id: objId });

  return deleted ? { action: "deleted", course: toCourseDTO(deleted) } : null;
}

export async function getCourseById(id: string): Promise<CourseDTO | null> {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  const doc = await db.collection<CourseDocument>("courses").findOne({ _id: new ObjectId(id) });
  if (!doc) return null;

  const [batchCount, openBatchCount] = await Promise.all([
    db.collection<BatchDocument>("batches").countDocuments({ courseId: doc._id }),
    db.collection<BatchDocument>("batches").countDocuments({
      courseId: doc._id,
      status: "open",
      $expr: { $lt: ["$enrolledCount", "$capacity"] },
    }),
  ]);

  return toCourseDTO(doc, { batchCount, openBatchCount });
}

export async function getPublishedCourseBySlug(slug: string): Promise<CourseDTO | null> {
  const db = await getDb();
  const doc = await db
    .collection<CourseDocument>("courses")
    .findOne({ slug: slug.trim().toLowerCase(), status: "published" });

  if (!doc) return null;
  return toCourseDTO(doc);
}

export async function getPublicCourseBySlug(slug: string): Promise<CourseDTO | null> {
  const db = await getDb();
  const doc = await db
    .collection<CourseDocument>("courses")
    .findOne({
      slug: slug.trim().toLowerCase(),
      status: { $in: ["published", "draft"] },
    });

  if (!doc) return null;
  const [batchCount, openBatchCount] = await Promise.all([
    db.collection<BatchDocument>("batches").countDocuments({ courseId: doc._id }),
    db.collection<BatchDocument>("batches").countDocuments({
      courseId: doc._id,
      status: "open",
      $expr: { $lt: ["$enrolledCount", "$capacity"] },
    }),
  ]);
  return toCourseDTO(doc, { batchCount, openBatchCount });
}

export async function listCourses(
  filters: CourseFilterParams,
  options: { includeUnpublished: boolean; includeComingSoon?: boolean }
): Promise<{
  courses: CourseDTO[];
  total: number;
  page: number;
  totalPages: number;
  statusCounts?: {
    total: number;
    published: number;
    draft: number;
    archived: number;
  };
}> {
  const db = await getDb();
  const query: Filter<CourseDocument> = {};

  if (options.includeUnpublished) {
    if (filters.status && filters.status !== "All") {
      query.status = filters.status as CourseStatus;
    }
  } else if (options.includeComingSoon) {
    query.status = { $in: ["published", "draft"] };
  } else {
    query.status = "published";
  }

  if (filters.language && filters.language !== "All") {
    query.language = filters.language;
  }
  if (filters.courseType && filters.courseType !== "All") {
    query.courseType = filters.courseType as CourseDocument["courseType"];
  }
  if (filters.level && filters.level !== "All") {
    query.level = filters.level;
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query.basePrice = {};
    if (filters.minPrice !== undefined && Number.isFinite(filters.minPrice)) {
      query.basePrice.$gte = filters.minPrice;
    }
    if (filters.maxPrice !== undefined && Number.isFinite(filters.maxPrice)) {
      query.basePrice.$lte = filters.maxPrice;
    }
  }

  if (filters.search?.trim()) {
    const regex = new RegExp(filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [
      { title: regex },
      { shortDescription: regex },
      { language: regex },
      { level: regex },
      { examType: regex },
    ];
  }

  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(filters.limit) || 12));
  const skip = (page - 1) * limit;

  const coursesColl = db.collection<CourseDocument>("courses");
  const [docs, total, statusAgg] = await Promise.all([
    coursesColl
      .find(query)
      .sort({ isFeatured: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    coursesColl.countDocuments(query),
    options.includeUnpublished
      ? coursesColl
          .aggregate<{ _id: CourseStatus; count: number }>([
            { $group: { _id: "$status", count: { $sum: 1 } } },
          ])
          .toArray()
      : Promise.resolve([]),
  ]);

  const statusCounts = options.includeUnpublished
    ? statusAgg.reduce(
        (acc, row) => {
          acc.total += row.count;
          if (row._id === "published") acc.published = row.count;
          else if (row._id === "draft") acc.draft = row.count;
          else if (row._id === "archived") acc.archived = row.count;
          return acc;
        },
        { total: 0, published: 0, draft: 0, archived: 0 }
      )
    : undefined;

  if (docs.length === 0) {
    return {
      courses: [],
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      ...(statusCounts ? { statusCounts } : {}),
    };
  }

  const courseIds = docs.map((d) => d._id!);
  const batchStats = await db
    .collection<BatchDocument>("batches")
    .aggregate<{ _id: ObjectId; totalBatches: number; openBatches: number }>([
      { $match: { courseId: { $in: courseIds } } },
      {
        $group: {
          _id: "$courseId",
          totalBatches: { $sum: 1 },
          openBatches: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$status", "open"] },
                    { $lt: ["$enrolledCount", "$capacity"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ])
    .toArray();

  const statsMap = new Map(batchStats.map((s) => [s._id.toHexString(), s]));

  return {
    courses: docs.map((d) => {
      const st = statsMap.get(d._id!.toHexString());
      return toCourseDTO(d, {
        batchCount: st?.totalBatches ?? 0,
        openBatchCount: st?.openBatches ?? 0,
      });
    }),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    ...(statusCounts ? { statusCounts } : {}),
  };
}
