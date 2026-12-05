import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StatusBadge } from "../shared/StatusBadge";

interface RecentEnrollmentItem {
  id: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  batchName: string;
  paymentStatus: string;
  enrollmentStatus: string;
  enrolledAt: string;
}

export function RecentEnrollments({ items }: { items: RecentEnrollmentItem[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#09265D]">Recent Enrolments</h3>
        <Link
          href="/admin/enrollments"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2458CC] hover:text-[#09265D]"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-400 py-8 text-center">No enrolments recorded yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Batch</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#09265D]">{item.studentName}</p>
                    <p className="text-[11px] text-slate-400">{item.studentEmail}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-medium">{item.courseTitle}</td>
                  <td className="py-3 px-4 text-slate-600">{item.batchName}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={item.paymentStatus} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={item.enrollmentStatus} />
                  </td>
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                    {new Date(item.enrolledAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
