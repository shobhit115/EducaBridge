import React from "react";
import Link from "next/link";
import { Calendar, Clock, BookOpen, ArrowRight, Globe2 } from "lucide-react";
import type { StudentEnrollmentDTO } from "../types/enrollment.types";

export function EnrollmentCard({ enrollment }: { enrollment: StudentEnrollmentDTO }) {
  const course = enrollment.course;
  const batch = enrollment.batch;
  const isActive = enrollment.enrollmentStatus === "active";

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col">
      <div className="relative h-36 bg-gradient-to-r from-[#09265D] to-[#2458CC]">
        {course?.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/80">
            <Globe2 className="w-9 h-9" />
          </div>
        )}
        <span
          className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
            isActive
              ? "bg-emerald-500 text-white"
              : "bg-slate-800/80 text-white"
          }`}
        >
          {enrollment.enrollmentStatus}
        </span>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#2458CC] uppercase">
            <span>{course?.language || batch?.batchCode}</span>
            {course?.level && <span>• {course.level}</span>}
          </div>
          <h3 className="text-base font-extrabold text-[#09265D] leading-snug">
            {course?.title || batch?.batchName || "Enrolled Course"}
          </h3>

          {batch && (
            <div className="space-y-1 text-xs text-slate-600 pt-1">
              <p className="font-semibold text-slate-700">{batch.batchName}</p>
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                {batch.schedule}
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2458CC]" />
                {batch.classTimings}
              </p>
            </div>
          )}

          {course && (
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#2458CC]" />
              Duration: {course.courseDuration} {course.durationUnit}
            </p>
          )}
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          {typeof enrollment.progressPercent === "number" && enrollment.progressPercent > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-bold text-slate-500">
                <span>Progress</span>
                <span>{enrollment.progressPercent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#2458CC] rounded-full"
                  style={{ width: `${Math.min(100, enrollment.progressPercent)}%` }}
                />
              </div>
            </div>
          )}

          <Link
            href={`/student/my-courses/${enrollment.id}`}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold transition-colors"
          >
            <span>View Course</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
