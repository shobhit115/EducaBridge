import React from "react";
import Link from "next/link";
import { Mail, MessageCircle, BookOpen, Calendar } from "lucide-react";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";

export default function StudentSupportPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <StudentPageHeader
        title="Help & Support"
        description="Get assistance with your courses, batch schedules, or enrolments."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#09265D]">Academic & Technical Support</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Need help with a batch timing change, meeting link, or payment verification? Reach out
            to our admissions and academic support desk.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2458CC] hover:underline"
          >
            Open Contact Form
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#09265D]">Quick Portal Links</h2>
          <ul className="space-y-2 text-xs font-semibold text-[#2458CC]">
            <li>
              <Link href="/student/my-courses" className="inline-flex items-center gap-1.5 hover:underline">
                <BookOpen className="w-3.5 h-3.5" /> View My Active Courses
              </Link>
            </li>
            <li>
              <Link href="/student/schedule" className="inline-flex items-center gap-1.5 hover:underline">
                <Calendar className="w-3.5 h-3.5" /> Check Upcoming Class Schedule
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
