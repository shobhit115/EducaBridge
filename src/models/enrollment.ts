import type { ObjectId } from "mongodb";

export type EnrollmentStatus =
  | "pending"
  | "active"
  | "completed"
  | "cancelled"
  | "suspended";

export interface EnrollmentDocument {
  _id?: ObjectId;
  studentId: ObjectId;
  courseId?: ObjectId | null;
  batchId: ObjectId;
  paymentId?: ObjectId | null;
  enrollmentStatus: EnrollmentStatus;
  /** Legacy alias for backward compatibility */
  status?: string;
  enrolledAt: Date;
  accessStartDate?: Date | null;
  accessEndDate?: Date | null;
  progressPercent?: number;
  createdAt: Date;
  updatedAt: Date;
}
