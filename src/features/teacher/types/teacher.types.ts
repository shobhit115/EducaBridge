export interface TeacherBatchDTO {
  id: string;
  batchName: string;
  batchCode: string;
  batchType: "weekday" | "weekend";
  courseId: string | null;
  courseTitle: string;
  language: string;
  level: string;
  schedule: string;
  classTimings: string;
  timezone: string;
  startDate: string | null;
  endDate: string | null;
  capacity: number;
  enrolledCount: number;
  meetingLink?: string | null;
  status: string;
}

export interface TeacherSessionDTO {
  id: string;
  batchId: string;
  batchName: string;
  batchCode: string;
  courseTitle: string;
  title: string;
  topic?: string;
  scheduledAt: string;
  durationMinutes: number;
  timezone: string;
  status: "scheduled" | "live" | "completed" | "cancelled";
  meetingUrl?: string | null;
  notes?: string;
  enrolledCount: number;
  attendanceStatus: "pending" | "submitted";
  attendanceSubmittedAt?: string | null;
  isEnded: boolean;
}

export interface TeacherDashboardPayload {
  profile: {
    id: string;
    fullName: string;
    firstName: string;
    email: string;
    phone: string;
    preferredLanguage: string;
  };
  stats: {
    assignedBatches: number;
    totalAssignedStudents: number;
    upcomingClasses: number;
    classesConducted: number;
    attendancePending: number;
    pendingAssignmentsToReview: number;
  };
  todaySchedule: TeacherSessionDTO[];
  upcomingClasses: TeacherSessionDTO[];
  pendingAttendanceSessions: TeacherSessionDTO[];
  recentActivity: {
    id: string;
    action: string;
    createdAt: string;
    metadata?: Record<string, unknown>;
  }[];
}
