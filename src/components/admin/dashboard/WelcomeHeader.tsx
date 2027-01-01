import React from "react";
import Link from "next/link";
import { Plus, BookOpen, UserPlus, Users } from "lucide-react";

interface WelcomeHeaderProps {
  adminEmail: string;
}

export function WelcomeHeader({ adminEmail }: WelcomeHeaderProps) {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-[#2458CC]">{today}</p>
        <h1 className="text-xl sm:text-2xl font-bold text-[#09265D] tracking-tight">
          Welcome back, {adminEmail.split("@")[0] || "Admin"}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Monitor enrolments, active cohorts, revenue, and academy operations at a glance.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/courses/create"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Course
        </Link>
        <Link
          href="/admin/courses"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#09265D] text-xs font-semibold transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#2458CC]" />
          Manage Courses
        </Link>
        <Link
          href="/admin/teachers"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#09265D] text-xs font-semibold transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5 text-[#2458CC]" />
          Add Teacher
        </Link>
        <Link
          href="/admin/students"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#09265D] text-xs font-semibold transition-colors"
        >
          <Users className="w-3.5 h-3.5 text-[#2458CC]" />
          View Students
        </Link>
      </div>
    </div>
  );
}
