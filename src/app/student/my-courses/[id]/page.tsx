"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Video,
  Calendar,
  Clock,
  UserCheck,
  ExternalLink,
  BookOpen,
  FileText,
  Megaphone,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";
import { StatusBadge } from "@/components/student/shared/StatusBadge";

interface CourseLearningResponse {
  enrollment: StudentEnrollmentDTO;
  courseDetails: {
    description: string;
    learningOutcomes: string[];
    syllabus: { title: string; topics: string[] }[];
    learningMaterials: string[];
    prerequisites?: string;
    targetAudience?: string;
  } | null;
  sessions: {
    id: string;
    title: string;
    topic?: string;
    scheduledAt: string;
    durationMinutes: number;
    status: string;
    teacherName: string;
    meetingUrl?: string | null;
  }[];
  assignments: {
    id: string;
    title: string;
    description: string;
    dueAt: string;
    maxScore: number;
    submissionStatus: string;
    score?: number | null;
    feedback?: string | null;
  }[];
  announcements: {
    id: string;
    title: string;
    body: string;
    isPinned: boolean;
    publishedAt: string;
  }[];
}

export default function StudentEnrolledCourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [detail, setDetail] = useState<CourseLearningResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "overview" | "schedule" | "assignments" | "materials" | "announcements"
  >("overview");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/student/courses/${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || "Access denied.");
        } else {
          setDetail(data);
        }
      } catch {
        setErrorMsg("Failed to load course.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  if (errorMsg || !detail) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-base font-bold text-[#09265D]">
          {errorMsg || "Course access unavailable."}
        </p>
        <Link href="/student/my-courses" className="text-xs font-semibold text-[#2458CC] underline">
          Back to My Courses
        </Link>
      </div>
    );
  }

  const { enrollment, courseDetails, sessions, assignments, announcements } = detail;
  const { course, batch } = enrollment;
  const now = Date.now();
  const upcomingSessions = sessions.filter((s) => new Date(s.scheduledAt).getTime() >= now);
  const previousSessions = sessions.filter((s) => new Date(s.scheduledAt).getTime() < now);

  return (
    <div className="space-y-6">
      <Link
        href="/student/my-courses"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#09265D]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to My Courses
      </Link>

      {/* Course Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#2458CC] uppercase">
            {course?.language} • {course?.level} • {batch?.batchCode}
          </span>
          <StatusBadge status={enrollment.enrollmentStatus} />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">
          {course?.title || batch?.batchName || "Enrolled Course"}
        </h1>
        {batch && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F5F6F8]">
              <p className="text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2458CC]" /> Batch & Schedule
              </p>
              <p className="font-bold text-[#09265D] mt-0.5">
                {batch.batchName} ({batch.schedule})
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F6F8]">
              <p className="text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2458CC]" /> Class Timings
              </p>
              <p className="font-bold text-[#09265D] mt-0.5">
                {batch.classTimings} ({batch.timezone})
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F6F8]">
              <p className="text-slate-500 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#2458CC]" /> Instructor
              </p>
              <p className="font-bold text-[#09265D] mt-0.5">
                {batch.teacher?.fullName || "Assigned Soon"}
              </p>
            </div>
          </div>
        )}

        {enrollment.enrollmentStatus === "active" && batch?.meetingLink && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold">
              <Video className="w-4 h-4" />
              <span>Authorised Batch Classroom Link Ready</span>
            </div>
            <a
              href={batch.meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <span>Join Live Class</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "overview", label: "Course Overview" },
          { key: "schedule", label: `Class Schedule (${sessions.length})` },
          { key: "assignments", label: `Assignments (${assignments.length})` },
          { key: "materials", label: "Learning Information" },
          { key: "announcements", label: `Announcements (${announcements.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as typeof activeTab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === t.key
                ? "bg-[#2458CC] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-2xs">
          <h2 className="text-base font-bold text-[#09265D]">Course Overview</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
            {courseDetails?.description || course?.shortDescription || "Course details."}
          </p>
          {course && (
            <p className="text-xs text-slate-500">
              Duration: <strong>{course.courseDuration} {course.durationUnit}</strong> •{" "}
              {course.classesPerWeek} classes/week ({course.classDuration} mins each)
            </p>
          )}
        </div>
      )}

      {activeTab === "schedule" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5 shadow-2xs">
          <div className="space-y-3">
            <h2 className="text-base font-bold text-[#09265D]">Upcoming Classes</h2>
            {upcomingSessions.length === 0 ? (
              <p className="text-xs text-slate-400">No upcoming sessions scheduled yet.</p>
            ) : (
              <div className="space-y-2.5">
                {upcomingSessions.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#09265D]">{s.title}</p>
                      <p className="text-slate-500">
                        {new Date(s.scheduledAt).toLocaleString()} • {s.durationMinutes} mins •{" "}
                        {s.teacherName}
                      </p>
                    </div>
                    {s.meetingUrl && (
                      <a
                        href={s.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-[#2458CC] text-white font-semibold"
                      >
                        Join Class
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {previousSessions.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-600">Previous Class Dates</h3>
              <div className="space-y-2">
                {previousSessions.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-[#F5F6F8] flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-[#09265D]">{s.title}</span>
                    <span className="text-slate-500">
                      {new Date(s.scheduledAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "assignments" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#09265D] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2458CC]" /> Batch Assignments
            </h2>
            <Link href="/student/assignments" className="text-xs font-semibold text-[#2458CC]">
              Open Assignments Portal
            </Link>
          </div>
          {assignments.length === 0 ? (
            <p className="text-xs text-slate-400">No assignments posted for this batch yet.</p>
          ) : (
            <div className="space-y-3">
              {assignments.map((a) => (
                <div key={a.id} className="p-4 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#09265D]">{a.title}</p>
                    <StatusBadge status={a.submissionStatus} />
                  </div>
                  <p className="text-slate-600">{a.description}</p>
                  <p className="text-slate-400">
                    Due: {new Date(a.dueAt).toLocaleDateString()} • Max Score: {a.maxScore}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "materials" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5 shadow-2xs">
          {courseDetails?.learningOutcomes && courseDetails.learningOutcomes.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-base font-bold text-[#09265D]">Learning Outcomes</h2>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                {courseDetails.learningOutcomes.map((o, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {courseDetails?.syllabus && courseDetails.syllabus.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-base font-bold text-[#09265D] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#2458CC]" /> Syllabus
              </h2>
              <div className="space-y-2.5">
                {courseDetails.syllabus.map((mod, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-[#F5F6F8] space-y-1">
                    <p className="text-xs font-bold text-[#09265D]">
                      Module {idx + 1}: {mod.title}
                    </p>
                    <ul className="list-disc list-inside text-xs text-slate-600">
                      {mod.topics.map((t, tIdx) => (
                        <li key={tIdx}>{t}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {courseDetails?.learningMaterials && courseDetails.learningMaterials.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-base font-bold text-[#09265D]">Course Materials</h2>
              <ul className="list-disc list-inside text-xs sm:text-sm text-slate-600 space-y-1">
                {courseDetails.learningMaterials.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {activeTab === "announcements" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-2xs">
          <h2 className="text-base font-bold text-[#09265D] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#2458CC]" /> Course & Academy Announcements
          </h2>
          {announcements.length === 0 ? (
            <p className="text-xs text-slate-400">No announcements posted yet.</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div key={a.id} className="p-4 rounded-xl border border-slate-200 space-y-1 text-xs">
                  <p className="font-bold text-[#09265D]">{a.title}</p>
                  <p className="text-slate-600 leading-relaxed">{a.body}</p>
                  <p className="text-slate-400">
                    {new Date(a.publishedAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
