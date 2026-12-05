import type { ObjectId } from "mongodb";

export type BatchType = "weekday" | "weekend";
export type BatchStatus =
  | "upcoming"
  | "open"
  | "full"
  | "ongoing"
  | "completed"
  | "cancelled";

export interface WeeklyScheduleSlot {
  /** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
  weekday: number;
  /** 24-hour "HH:mm" in the batch's timezone */
  startTime: string;
  durationMinutes: number;
}

export interface BatchDocument {
  _id?: ObjectId;
  courseId?: ObjectId | null;
  batchName: string;
  batchCode: string;
  /** Legacy alias kept for backward compatibility with existing admin routes */
  code?: string;
  batchType: BatchType;
  language: string;
  level: string;
  startDate?: Date | null;
  endDate?: Date | null;
  schedule: string;
  classTimings: string;
  timezone: string;
  sessionsPerWeek?: number;
  defaultDurationMinutes?: number;
  weeklySchedule?: WeeklyScheduleSlot[];
  holidays?: string[];
  teacherId?: ObjectId | null;
  capacity: number;
  enrolledCount: number;
  /** Optional batch-specific fee; falls back to course.basePrice when null/undefined */
  price?: number | null;
  /** Stored server-side; only exposed to enrolled students, assigned teacher, and admins */
  meetingLink?: string | null;
  status: BatchStatus;
  createdAt: Date;
  updatedAt: Date;
}
