import type { EnrollmentStatus } from "@/models/enrollment";
import type { CourseDTO } from "@/features/courses/types/course.types";
import type { BatchDTO } from "@/features/batches/types/batch.types";

export type { EnrollmentStatus };

export interface StudentEnrollmentDTO {
  id: string;
  studentId: string;
  courseId: string | null;
  batchId: string;
  paymentId: string | null;
  enrollmentStatus: EnrollmentStatus;
  enrolledAt: string;
  accessStartDate: string | null;
  accessEndDate: string | null;
  progressPercent: number;
  course: Pick<
    CourseDTO,
    | "id"
    | "title"
    | "slug"
    | "shortDescription"
    | "language"
    | "courseType"
    | "level"
    | "thumbnail"
    | "courseDuration"
    | "durationUnit"
    | "classesPerWeek"
    | "classDuration"
  > | null;
  batch: Pick<
    BatchDTO,
    | "id"
    | "batchName"
    | "batchCode"
    | "batchType"
    | "schedule"
    | "classTimings"
    | "timezone"
    | "startDate"
    | "endDate"
    | "status"
    | "teacher"
    | "meetingLink"
  > | null;
}
