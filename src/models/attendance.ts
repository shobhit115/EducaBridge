import type { ObjectId } from "mongodb";

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceDocument {
  _id?: ObjectId;
  sessionId: ObjectId;
  batchId: ObjectId;
  courseId?: ObjectId | null;
  studentId: ObjectId;
  teacherId: ObjectId;
  status: AttendanceStatus;
  remarks?: string;
  markedAt: Date;
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttendanceCorrectionDocument {
  _id?: ObjectId;
  attendanceId: ObjectId;
  sessionId: ObjectId;
  batchId: ObjectId;
  studentId: ObjectId;
  originalStatus: AttendanceStatus;
  updatedStatus: AttendanceStatus;
  reason: string;
  correctedById: ObjectId;
  correctedByEmail: string;
  correctedByRole: "teacher" | "admin";
  correctedAt: Date;
}
