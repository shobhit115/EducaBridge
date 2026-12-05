import type { WeeklyScheduleSlot } from "@/models/batch";

export interface PlannedSessionPreview {
  tempId: string;
  sessionNumber: number;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm (24h) */
  startTime: string;
  /** HH:mm (24h) */
  endTime: string;
  durationMinutes: number;
  scheduledAtIso: string;
  title: string;
  topic?: string;
  isManuallyEdited?: boolean;
  isExtra?: boolean;
}

export const WEEKDAY_OPTIONS = [
  { weekday: 1, short: "Mon", label: "Monday" },
  { weekday: 2, short: "Tue", label: "Tuesday" },
  { weekday: 3, short: "Wed", label: "Wednesday" },
  { weekday: 4, short: "Thu", label: "Thursday" },
  { weekday: 5, short: "Fri", label: "Friday" },
  { weekday: 6, short: "Sat", label: "Saturday" },
  { weekday: 0, short: "Sun", label: "Sunday" },
] as const;

export const TIMEZONE_OFFSETS_MINUTES: Record<string, number> = {
  "IST (UTC+5:30)": 330,
  "Asia/Kolkata": 330,
  "UTC (UTC+0:00)": 0,
  "CET (UTC+1:00)": 60,
  "EST (UTC-5:00)": -300,
  "PST (UTC-8:00)": -480,
  "GST (UTC+4:00)": 240,
};

export function getTimezoneOffsetMinutes(timezone?: string): number {
  if (!timezone) return 330;
  return TIMEZONE_OFFSETS_MINUTES[timezone] ?? 330;
}

export function toIsoFromDateAndTime(
  dateStr: string,
  timeStr: string,
  timezone?: string
): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const offsetMinutes = getTimezoneOffsetMinutes(timezone);
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0, 0) - offsetMinutes * 60 * 1000;
  return new Date(utcMs).toISOString();
}

export function computeEndTime(startTime: string, durationMinutes: number): string {
  const [hh, mm] = startTime.split(":").map(Number);
  const total = hh * 60 + mm + durationMinutes;
  const endH = Math.floor((total % (24 * 60)) / 60);
  const endM = total % 60;
  return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
}

export function formatTime12h(time24: string): string {
  const [hh, mm] = time24.split(":").map(Number);
  const suffix = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
}

export function formatWeeklySummary(
  weeklySchedule: WeeklyScheduleSlot[],
  timezone?: string
): { schedule: string; classTimings: string } {
  if (weeklySchedule.length === 0) {
    return { schedule: "TBD", classTimings: "TBD" };
  }
  const order = [1, 2, 3, 4, 5, 6, 0];
  const sorted = [...weeklySchedule].sort(
    (a, b) => order.indexOf(a.weekday) - order.indexOf(b.weekday)
  );
  const dayNames = sorted.map(
    (s) => WEEKDAY_OPTIONS.find((w) => w.weekday === s.weekday)?.short || ""
  );
  const first = sorted[0];
  const end = computeEndTime(first.startTime, first.durationMinutes);
  const allSameTime = sorted.every(
    (s) =>
      s.startTime === first.startTime &&
      s.durationMinutes === first.durationMinutes
  );

  return {
    schedule: dayNames.join(", "),
    classTimings: allSameTime
      ? `${formatTime12h(first.startTime)} – ${formatTime12h(end)}`
      : `${formatTime12h(first.startTime)} (${sorted.length} slots/wk${timezone ? `, ${timezone}` : ""})`,
  };
}

export function validateWeeklySchedule(
  weeklySchedule: WeeklyScheduleSlot[],
  sessionsPerWeek: number
): { valid: true } | { valid: false; error: string } {
  if (!Number.isInteger(sessionsPerWeek) || sessionsPerWeek < 1 || sessionsPerWeek > 7) {
    return { valid: false, error: "Sessions per week must be between 1 and 7." };
  }
  if (weeklySchedule.length !== sessionsPerWeek) {
    return {
      valid: false,
      error: `Please select exactly ${sessionsPerWeek} weekday(s) to match ${sessionsPerWeek} session(s) per week (currently ${weeklySchedule.length} selected).`,
    };
  }
  const seenDays = new Set<number>();
  for (const slot of weeklySchedule) {
    if (slot.weekday < 0 || slot.weekday > 6) {
      return { valid: false, error: "Invalid weekday in weekly schedule." };
    }
    if (seenDays.has(slot.weekday)) {
      return { valid: false, error: "Duplicate weekday in weekly schedule." };
    }
    seenDays.add(slot.weekday);

    if (!/^\d{2}:\d{2}$/.test(slot.startTime)) {
      return { valid: false, error: "Each weekday must have a valid HH:mm start time." };
    }
    if (
      !Number.isFinite(slot.durationMinutes) ||
      slot.durationMinutes < 15 ||
      slot.durationMinutes > 360
    ) {
      return {
        valid: false,
        error: "Session duration must be between 15 and 360 minutes.",
      };
    }
  }
  return { valid: true };
}

export function generatePlannedSessions(params: {
  startDate: string;
  endDate: string;
  weeklySchedule: WeeklyScheduleSlot[];
  holidays?: string[];
  timezone?: string;
  courseTitle?: string;
  startSessionNumber?: number;
}): PlannedSessionPreview[] {
  const {
    startDate,
    endDate,
    weeklySchedule,
    holidays = [],
    timezone = "IST (UTC+5:30)",
    courseTitle = "Class",
    startSessionNumber = 1,
  } = params;

  if (!startDate || !endDate || weeklySchedule.length === 0) return [];

  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  const startUtc = new Date(Date.UTC(sy, sm - 1, sd));
  const endUtc = new Date(Date.UTC(ey, em - 1, ed));
  if (Number.isNaN(startUtc.getTime()) || Number.isNaN(endUtc.getTime()) || endUtc < startUtc) {
    return [];
  }

  const holidaySet = new Set(holidays);
  const slotByWeekday = new Map(weeklySchedule.map((s) => [s.weekday, s]));
  const result: PlannedSessionPreview[] = [];

  let sessionNumber = startSessionNumber;
  const cursor = new Date(startUtc);
  // Guard against accidental multi-year loops (max 365 days)
  for (let i = 0; i <= 366 && cursor <= endUtc; i++) {
    const y = cursor.getUTCFullYear();
    const m = String(cursor.getUTCMonth() + 1).padStart(2, "0");
    const d = String(cursor.getUTCDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${d}`;
    const weekday = cursor.getUTCDay();

    if (!holidaySet.has(dateStr)) {
      const slot = slotByWeekday.get(weekday);
      if (slot) {
        const endTime = computeEndTime(slot.startTime, slot.durationMinutes);
        const scheduledAtIso = toIsoFromDateAndTime(dateStr, slot.startTime, timezone);
        result.push({
          tempId: `plan_${dateStr}_${slot.startTime}`,
          sessionNumber,
          date: dateStr,
          startTime: slot.startTime,
          endTime,
          durationMinutes: slot.durationMinutes,
          scheduledAtIso,
          title: `${courseTitle} — Session ${sessionNumber}`,
          isManuallyEdited: false,
          isExtra: false,
        });
        sessionNumber += 1;
      }
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return result;
}

export function detectPlannedOverlaps(
  sessions: { tempId: string; scheduledAtIso: string; durationMinutes: number }[]
): string[] {
  const sorted = [...sessions].sort(
    (a, b) => new Date(a.scheduledAtIso).getTime() - new Date(b.scheduledAtIso).getTime()
  );
  const conflictIds = new Set<string>();
  for (let i = 0; i < sorted.length - 1; i++) {
    const currStart = new Date(sorted[i].scheduledAtIso).getTime();
    const currEnd = currStart + sorted[i].durationMinutes * 60 * 1000;
    const nextStart = new Date(sorted[i + 1].scheduledAtIso).getTime();
    if (nextStart < currEnd) {
      conflictIds.add(sorted[i].tempId);
      conflictIds.add(sorted[i + 1].tempId);
    }
  }
  return Array.from(conflictIds);
}
