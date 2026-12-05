import React from "react";
import type { StudentProfileDTO } from "../../types/student.types";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function StudentWelcome({ profile }: { profile: StudentProfileDTO }) {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-[#F2F6FF] border border-[#2458CC]/20 text-[#2458CC] flex items-center justify-center text-lg font-bold uppercase shrink-0">
          {profile.firstName.charAt(0) || "S"}
        </div>
        <div>
          <p className="text-xs font-semibold text-[#2458CC]">{today}</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#09265D] tracking-tight">
            {getGreeting()}, {profile.firstName}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Welcome back to your learning journey. Here&apos;s what&apos;s happening with your courses.
          </p>
        </div>
      </div>
    </div>
  );
}
