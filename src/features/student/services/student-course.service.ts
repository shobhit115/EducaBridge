import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AssignmentDocument } from "@/models/assignment";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
import type { SubmissionDocument } from "@/models/submission";
import type { UserDocument } from "@/models/user";
import { getStudentEnrolledCourseById } from "@/features/enrollments/services/enrollment.service";

export async function getEnrolledCourseLearningDetail(
  studentId: ObjectId,
  enrollmentId: string
) {
  const enrollment = await getStudentEnrolledCourseById(studentId, enrollmentId);
  if (!enrollment) return null;

  const db = await getDb();
  const batchObjId = ObjectId.isValid(enrollment.batchId)
    ? new ObjectId(enrollment.batchId)
    : null;
  const courseObjId =
    enrollment.courseId && ObjectId.isValid(enrollment.courseId)
      ? new ObjectId(enrollment.courseId)
      : null;

  const [courseDoc, sessionsRaw, assignmentsRaw, submissionsRaw, announcementsRaw] =
    await Promise.all([
      courseObjId
        ? db.collection<CourseDocument>("courses").findOne({ _id: courseObjId })
        : null,
      batchObjId
        ? db
            .collection<ClassSessionDocument>("classSessions")
            .find({ batchId: batchObjId, status: { $ne: "cancelled" } })
            .sort({ scheduledAt: 1 })
            .toArray()
        : [],
      batchObjId
        ? db
            .collection<AssignmentDocument>("assignments")
            .find({ batchId: batchObjId })
            .sort({ dueAt: 1 })
            .toArray()
        : [],
      batchObjId
        ? db
            .collection<SubmissionDocument>("submissions")
            .find({ studentId, batchId: batchObjId })
            .toArray()
        : [],
      db
        .collection("announcements")
        .find({
          status: { $ne: "draft" },
          $or: [
            { targetRole: { $in: ["all", "student"] }, batchId: { $in: [null, undefined] } },
            ...(batchObjId ? [{ batchId: batchObjId }] : []),
          ],
        })
        .sort({ isPinned: -1, createdAt: -1 })
        .limit(8)
        .toArray(),
    ]);

  const teacherIds = Array.from(
    new Set([
      ...sessionsRaw.map((s) => s.teacherId.toHexString()),
      ...assignmentsRaw.map((a) => a.teacherId.toHexString()),
    ])
  ).map((id) => new ObjectId(id));

  const teachers = teacherIds.length
    ? await db
        .collection<UserDocument>("users")
        .find({ _id: { $in: teacherIds } })
        .toArray()
    : [];
  const teacherMap = new Map(teachers.map((t) => [t._id!.toHexString(), t]));
  const subMap = new Map(submissionsRaw.map((s) => [s.assignmentId.toHexString(), s]));
  const now = Date.now();

  return {
    enrollment,
    courseDetails: courseDoc
      ? {
          description: courseDoc.description,
          learningOutcomes: courseDoc.learningOutcomes ?? [],
          syllabus: courseDoc.syllabus ?? [],
          learningMaterials: courseDoc.learningMaterials ?? [],
          prerequisites: courseDoc.prerequisites,
          targetAudience: courseDoc.targetAudience,
        }
      : null,
    sessions: sessionsRaw.map((s) => ({
      id: s._id!.toHexString(),
      title: s.title,
      topic: s.topic,
      scheduledAt: s.scheduledAt.toISOString(),
      durationMinutes: s.durationMinutes,
      status: s.status,
      teacherName:
        teacherMap.get(s.teacherId.toHexString())?.fullName ||
        enrollment.batch?.teacher?.fullName ||
        "Instructor",
      meetingUrl:
        enrollment.enrollmentStatus === "active"
          ? s.meetingUrl || enrollment.batch?.meetingLink || null
          : null,
    })),
    assignments: assignmentsRaw.map((a) => {
      const sub = subMap.get(a._id!.toHexString());
      let submissionStatus = "pending";
      if (sub) {
        submissionStatus = sub.status === "graded" || sub.status === "returned" ? "reviewed" : "submitted";
      } else if (a.dueAt.getTime() < now) {
        submissionStatus = "overdue";
      }
      return {
        id: a._id!.toHexString(),
        title: a.title,
        description: a.description,
        dueAt: a.dueAt.toISOString(),
        maxScore: a.maxScore,
        submissionStatus,
        score: sub?.score ?? null,
        feedback: sub?.feedback ?? null,
      };
    }),
    announcements: announcementsRaw.map((a) => ({
      id: a._id!.toHexString(),
      title: a.title,
      body: a.body,
      isPinned: Boolean(a.isPinned),
      publishedAt: (a.publishedAt ? new Date(a.publishedAt) : a.createdAt).toISOString(),
    })),
  };
}
