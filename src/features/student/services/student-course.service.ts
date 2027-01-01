import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AttendanceDocument } from "@/models/attendance";
import type { ClassSessionDocument } from "@/models/classSession";
import type { CourseDocument } from "@/models/course";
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

  const [courseDoc, sessionsRaw, announcementsRaw, attendanceRaw] =
    await Promise.all([
      courseObjId
        ? db.collection<CourseDocument>("courses").findOne({ _id: courseObjId })
        : null,
      batchObjId
        ? db
            .collection<ClassSessionDocument>("classSessions")
            .find({ batchId: batchObjId })
            .sort({ scheduledAt: 1 })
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
      batchObjId
        ? db
            .collection<AttendanceDocument>("attendance")
            .find({ batchId: batchObjId, studentId })
            .toArray()
        : [],
    ]);

  const attendanceBySession = new Map(
    attendanceRaw.map((a) => [a.sessionId.toHexString(), a.status])
  );

  const present = attendanceRaw.filter((a) => a.status === "present").length;
  const late = attendanceRaw.filter((a) => a.status === "late").length;
  const absent = attendanceRaw.filter((a) => a.status === "absent").length;
  const excused = attendanceRaw.filter((a) => a.status === "excused").length;
  const totalMarked = attendanceRaw.length;
  const attendancePercent =
    totalMarked > 0 ? Math.round(((present + late) / totalMarked) * 100) : null;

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
    attendanceSummary: {
      present,
      late,
      absent,
      excused,
      totalMarked,
      attendancePercent,
    },
    sessions: sessionsRaw.map((s, idx) => ({
      id: s._id!.toHexString(),
      sessionNumber: s.sessionNumber ?? idx + 1,
      title: s.title,
      topic: s.topic,
      scheduledAt: s.scheduledAt.toISOString(),
      endTime: s.endTime
        ? s.endTime.toISOString()
        : new Date(s.scheduledAt.getTime() + s.durationMinutes * 60 * 1000).toISOString(),
      durationMinutes: s.durationMinutes,
      status: s.status,
      teacherName:
        teacherMap.get(s.teacherId.toHexString())?.fullName ||
        enrollment.batch?.teacher?.fullName ||
        "Instructor",
      meetingUrl:
        enrollment.enrollmentStatus === "active" && s.status !== "cancelled"
          ? s.meetingUrl || enrollment.batch?.meetingLink || null
          : null,
      myAttendance: attendanceBySession.get(s._id!.toHexString()) ?? null,
    })),
    announcements: announcementsRaw.map((a) => ({
      id: a._id!.toHexString(),
      title: a.title,
      body: a.body,
      isPinned: Boolean(a.isPinned),
      publishedAt: (a.publishedAt ? new Date(a.publishedAt) : a.createdAt).toISOString(),
    })),
  };
}
