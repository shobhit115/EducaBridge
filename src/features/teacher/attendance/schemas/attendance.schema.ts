import type { AttendanceStatus } from "@/models/attendance";

export interface AttendanceMarkInput {
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
}

const VALID_STATUSES: AttendanceStatus[] = ["present", "absent", "late", "excused"];

export function validateAttendanceSubmission(
  rawEntries: unknown,
  expectedStudentIds: string[]
): { valid: true; entries: AttendanceMarkInput[] } | { valid: false; error: string } {
  if (!Array.isArray(rawEntries)) {
    return { valid: false, error: "Attendance entries must be a list." };
  }

  const expectedSet = new Set(expectedStudentIds);
  const seen = new Set<string>();
  const entries: AttendanceMarkInput[] = [];

  for (const item of rawEntries) {
    const row = item as { studentId?: unknown; status?: unknown; remarks?: unknown };
    const studentId = String(row?.studentId || "").trim();
    const status = String(row?.status || "").trim() as AttendanceStatus;
    const remarks = row?.remarks ? String(row.remarks).trim().slice(0, 300) : undefined;

    if (!studentId || !expectedSet.has(studentId)) {
      return { valid: false, error: "Invalid or unauthorized student in attendance list." };
    }
    if (!VALID_STATUSES.includes(status)) {
      return {
        valid: false,
        error: "All enrolled students must be marked as Present, Absent, Late, or Excused before submitting.",
      };
    }
    if (seen.has(studentId)) {
      return { valid: false, error: "Duplicate student entry in attendance submission." };
    }
    seen.add(studentId);
    entries.push({ studentId, status, remarks });
  }

  if (entries.length !== expectedSet.size) {
    return {
      valid: false,
      error: `${expectedSet.size - entries.length} student(s) remain unmarked. Please mark every student before submitting.`,
    };
  }

  return { valid: true, entries };
}
