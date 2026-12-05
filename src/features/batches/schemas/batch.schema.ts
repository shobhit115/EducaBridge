import type { BatchStatus, BatchType, WeeklyScheduleSlot } from "@/models/batch";
import type { PlannedSessionInput } from "../types/batch.types";
import { validateWeeklySchedule } from "../services/schedule-generator";

export interface BatchPayload {
  courseId: string;
  batchName: string;
  batchCode?: string;
  batchType: BatchType;
  startDate?: string | null;
  endDate?: string | null;
  schedule: string;
  classTimings: string;
  timezone: string;
  sessionsPerWeek?: number;
  defaultDurationMinutes?: number;
  weeklySchedule?: WeeklyScheduleSlot[];
  holidays?: string[];
  plannedSessions?: PlannedSessionInput[];
  teacherId?: string | null;
  capacity: number;
  price?: number | null;
  meetingLink?: string | null;
  status: BatchStatus;
}

const VALID_STATUSES: BatchStatus[] = [
  "upcoming",
  "open",
  "full",
  "ongoing",
  "completed",
  "cancelled",
];

export function validateBatchPayload(
  raw: Record<string, unknown>
): { valid: true; data: BatchPayload } | { valid: false; error: string } {
  const courseId = String(raw.courseId || "").trim();
  const batchName = String(raw.batchName || "").trim();
  const batchCode = raw.batchCode ? String(raw.batchCode).trim().toUpperCase() : undefined;
  const batchType = String(raw.batchType || "weekday").trim() as BatchType;
  const schedule = String(raw.schedule || "").trim();
  const classTimings = String(raw.classTimings || "").trim();
  const timezone = String(raw.timezone || "IST (UTC+5:30)").trim();
  const teacherId = raw.teacherId ? String(raw.teacherId).trim() : null;
  const capacity = Number(raw.capacity);
  const price =
    raw.price !== undefined && raw.price !== "" && raw.price !== null
      ? Number(raw.price)
      : null;
  const meetingLink = raw.meetingLink ? String(raw.meetingLink).trim() : null;
  const status = String(raw.status || "upcoming").trim() as BatchStatus;
  const startDate = raw.startDate ? String(raw.startDate).trim() : null;
  const endDate = raw.endDate ? String(raw.endDate).trim() : null;

  const sessionsPerWeek =
    raw.sessionsPerWeek !== undefined ? Number(raw.sessionsPerWeek) : undefined;
  const defaultDurationMinutes =
    raw.defaultDurationMinutes !== undefined
      ? Number(raw.defaultDurationMinutes)
      : undefined;

  const weeklySchedule = Array.isArray(raw.weeklySchedule)
    ? (raw.weeklySchedule as WeeklyScheduleSlot[])
    : undefined;
  const holidays = Array.isArray(raw.holidays)
    ? raw.holidays.map((h) => String(h).trim()).filter(Boolean)
    : undefined;
  const plannedSessions = Array.isArray(raw.plannedSessions)
    ? (raw.plannedSessions as PlannedSessionInput[])
    : undefined;

  if (!courseId) {
    return { valid: false, error: "courseId is required." };
  }
  if (batchName.length < 2) {
    return { valid: false, error: "Batch name must be at least 2 characters." };
  }
  if (batchType !== "weekday" && batchType !== "weekend") {
    return { valid: false, error: "Batch type must be 'weekday' or 'weekend'." };
  }
  if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
    return { valid: false, error: "Batch end date cannot be before start date." };
  }
  if (weeklySchedule && sessionsPerWeek !== undefined) {
    const check = validateWeeklySchedule(weeklySchedule, sessionsPerWeek);
    if (!check.valid) return check;
  }
  if (!schedule) {
    return { valid: false, error: "Class schedule is required." };
  }
  if (!classTimings) {
    return { valid: false, error: "Daily class timings are required." };
  }
  if (!Number.isFinite(capacity) || capacity < 1) {
    return { valid: false, error: "Batch capacity must be at least 1." };
  }
  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    return { valid: false, error: "Batch price must be a valid non-negative number." };
  }
  if (!VALID_STATUSES.includes(status)) {
    return { valid: false, error: "Invalid batch status." };
  }

  return {
    valid: true,
    data: {
      courseId,
      batchName,
      batchCode,
      batchType,
      startDate,
      endDate,
      schedule,
      classTimings,
      timezone,
      sessionsPerWeek,
      defaultDurationMinutes,
      weeklySchedule,
      holidays,
      plannedSessions,
      teacherId,
      capacity,
      price,
      meetingLink,
      status,
    },
  };
}
