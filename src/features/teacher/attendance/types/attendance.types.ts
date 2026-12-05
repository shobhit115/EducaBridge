import type { AttendanceStatus } from "@/models/attendance";

export type { AttendanceStatus };

export interface AttendanceRosterStudent {
  studentId: string;
  fullName: string;
  email: string;
  enrollmentStatus: string;
  status: AttendanceStatus | "unmarked";
  remarks: string;
  attendanceId?: string;
}

export interface AttendanceSessionDetail {
  session: {
    id: string;
    batchId: string;
    batchName: string;
    batchCode: string;
    courseTitle: string;
    title: string;
    scheduledAt: string;
    durationMinutes: number;
    timezone: string;
    status: string;
    attendanceStatus: "pending" | "submitted";
    attendanceSubmittedAt: string | null;
    isEnded: boolean;
    canSubmit: boolean;
    canCorrect: boolean;
  };
  students: AttendanceRosterStudent[];
  corrections: {
    id: string;
    studentName: string;
    originalStatus: AttendanceStatus;
    updatedStatus: AttendanceStatus;
    reason: string;
    correctedByEmail: string;
    correctedAt: string;
  }[];
}
