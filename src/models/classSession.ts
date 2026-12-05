import type { ObjectId } from "mongodb";

export type ClassSessionStatus = "scheduled" | "live" | "completed" | "cancelled";

export interface ClassSessionDocument {
  _id?: ObjectId;
  batchId: ObjectId;
  teacherId: ObjectId;
  title: string;
  topic?: string;
  sessionNumber?: number;
  scheduledAt: Date;
  endTime?: Date | null;
  durationMinutes: number;
  /** Only visible to enrolled students, assigned teacher, and admins */
  meetingUrl: string;
  recordingUrl?: string | null;
  status: ClassSessionStatus;
  notes?: string;
  conductedAt?: Date | null;
  attendanceStatus?: "pending" | "submitted";
  attendanceSubmittedBy?: ObjectId | null;
  attendanceSubmittedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
