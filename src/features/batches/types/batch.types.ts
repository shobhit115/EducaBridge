import type { BatchStatus, BatchType, WeeklyScheduleSlot } from "@/models/batch";

export type { BatchStatus, BatchType, WeeklyScheduleSlot };

export interface PlannedSessionInput {
  tempId?: string;
  sessionNumber: number;
  date: string;
  startTime: string;
  durationMinutes: number;
  scheduledAtIso?: string;
  title: string;
  topic?: string;
  isManuallyEdited?: boolean;
  isExtra?: boolean;
}

export interface BatchDTO {
  id: string;
  courseId: string | null;
  batchName: string;
  batchCode: string;
  batchType: BatchType;
  language: string;
  level: string;
  startDate: string | null;
  endDate: string | null;
  schedule: string;
  classTimings: string;
  timezone: string;
  sessionsPerWeek?: number;
  defaultDurationMinutes?: number;
  weeklySchedule?: WeeklyScheduleSlot[];
  holidays?: string[];
  teacherId: string | null;
  teacher: { id: string; fullName: string; email: string } | null;
  capacity: number;
  enrolledCount: number;
  availableSeats: number;
  /** Effective batch fee in INR (batch.price ?? course.basePrice) */
  price: number | null;
  /** Only included for authorized admins, assigned teachers, and enrolled students */
  meetingLink?: string | null;
  status: BatchStatus;
  createdAt: string;
  updatedAt: string;
}
