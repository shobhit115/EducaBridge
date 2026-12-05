import React from "react";
import Link from "next/link";
import { BookOpen, Calendar, ClipboardCheck, FileText, Award } from "lucide-react";

interface StudentStatsProps {
  stats: {
    activeCourses: number;
    upcomingClasses: number;
    pendingAssignments: number;
    completedCourses: number;
    attendanceRate?: number | null;
    markedSessions?: number;
  };
}

export function StudentStats({ stats }: StudentStatsProps) {
  const attendanceDisplay =
    stats.attendanceRate !== null && stats.attendanceRate !== undefined
      ? `${stats.attendanceRate}%`
      : "—";

  const cards = [
    { label: "My Active Courses", value: stats.activeCourses, icon: BookOpen, href: "/student/my-courses" },
    { label: "Upcoming Classes", value: stats.upcomingClasses, icon: Calendar, href: "/student/schedule" },
    { label: "Attendance Rate", value: attendanceDisplay, icon: ClipboardCheck, href: "/student/attendance" },
    { label: "Pending Assignments", value: stats.pendingAssignments, icon: FileText, href: "/student/assignments" },
    { label: "Completed Courses", value: stats.completedCourses, icon: Award, href: "/student/my-courses" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map(({ label, value, icon: Icon, href }) => (
        <Link
          key={label}
          href={href}
          className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs flex items-start justify-between gap-3 hover:border-[#2458CC]/40 hover:shadow-sm transition-all"
        >
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">{label}</p>
            <p className="text-xl sm:text-2xl font-bold text-[#09265D]">{value}</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
        </Link>
      ))}
    </div>
  );
}
