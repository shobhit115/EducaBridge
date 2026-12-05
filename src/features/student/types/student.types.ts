import type { CourseDTO } from "@/features/courses/types/course.types";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";

export interface StudentProfileDTO {
  id: string;
  fullName: string;
  firstName: string;
  email: string;
  phone: string;
  preferredLanguage: string;
  createdAt: string;
}

export interface StudentClassSessionDTO {
  id: string;
  batchId: string;
  batchName: string;
  batchCode: string;
  courseId: string | null;
  courseTitle: string;
  language: string;
  teacherName: string;
  title: string;
  topic?: string;
  scheduledAt: string;
  durationMinutes: number;
  timezone: string;
  status: "scheduled" | "live" | "completed" | "cancelled";
  meetingUrl?: string | null;
  attendanceStatus?: "present" | "absent" | "late" | "excused" | "not_marked";
  attendanceRemarks?: string;
}

export type StudentAssignmentStatus = "pending" | "submitted" | "reviewed" | "overdue";

export interface StudentAssignmentDTO {
  id: string;
  batchId: string;
  batchName: string;
  courseTitle: string;
  teacherName: string;
  title: string;
  description: string;
  assignedAt: string;
  dueAt: string;
  maxScore: number;
  attachmentUrl?: string | null;
  submissionStatus: StudentAssignmentStatus;
  submittedAt?: string | null;
  submissionContent?: string | null;
  score?: number | null;
  feedback?: string | null;
}

export interface StudentAnnouncementDTO {
  id: string;
  title: string;
  body: string;
  targetRole: string;
  batchId?: string | null;
  isPinned: boolean;
  publishedAt: string;
}

export interface StudentNotificationDTO {
  id: string;
  title: string;
  message: string;
  channel: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export interface StudentAttendanceSummaryDTO {
  totalMarkedSessions: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  attendanceRate: number | null;
}

export interface StudentBatchAttendanceDTO {
  batchId: string;
  batchName: string;
  batchCode: string;
  courseTitle: string;
  totalMarkedSessions: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  attendanceRate: number | null;
}

export interface StudentAttendanceRecordDTO {
  id: string;
  sessionId: string;
  sessionTitle: string;
  topic?: string;
  scheduledAt: string;
  durationMinutes: number;
  batchId: string;
  batchName: string;
  batchCode: string;
  courseTitle: string;
  teacherName: string;
  status: "present" | "absent" | "late" | "excused";
  remarks?: string;
  markedAt: string;
  submittedAt: string;
}

export interface StudentAttendancePayload {
  summary: StudentAttendanceSummaryDTO;
  batches: StudentBatchAttendanceDTO[];
  records: StudentAttendanceRecordDTO[];
}

export interface StudentDashboardPayload {
  profile: StudentProfileDTO;
  stats: {
    activeCourses: number;
    upcomingClasses: number;
    pendingAssignments: number;
    completedCourses: number;
    unreadNotifications: number;
    attendanceRate: number | null;
    markedSessions: number;
  };
  activeEnrollments: (StudentEnrollmentDTO & {
    nextClass?: StudentClassSessionDTO | null;
  })[];
  historyEnrollments: StudentEnrollmentDTO[];
  upcomingClasses: StudentClassSessionDTO[];
  pendingAssignments: StudentAssignmentDTO[];
  announcements: StudentAnnouncementDTO[];
  featuredCourses: CourseDTO[];
}
