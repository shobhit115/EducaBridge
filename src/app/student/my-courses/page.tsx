"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Compass, BookOpen, Loader2 } from "lucide-react";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { EmptyState } from "@/components/student/shared/EmptyState";
import { EnrollmentCard } from "@/features/enrollments/components/EnrollmentCard";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";

type CourseFilterTab = "all" | "active" | "upcoming" | "completed" | "cancelled";

export default function StudentMyCoursesPage() {
  const [active, setActive] = useState<StudentEnrollmentDTO[]>([]);
  const [history, setHistory] = useState<StudentEnrollmentDTO[]>([]);
  const [filter, setFilter] = useState<CourseFilterTab>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/student/my-courses");
        if (res.ok) {
          const data = await res.json();
          setActive(data.active || []);
          setHistory(data.history || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const allEnrollments = useMemo(() => [...active, ...history], [active, history]);

  const filtered = useMemo(() => {
    if (filter === "all") return allEnrollments;
    if (filter === "active") return allEnrollments.filter((e) => e.enrollmentStatus === "active");
    if (filter === "upcoming") {
      return allEnrollments.filter(
        (e) => e.enrollmentStatus === "active" && e.batch?.status === "upcoming"
      );
    }
    if (filter === "completed") {
      return allEnrollments.filter((e) => e.enrollmentStatus === "completed");
    }
    return allEnrollments.filter(
      (e) => e.enrollmentStatus === "cancelled" || e.enrollmentStatus === "suspended"
    );
  }, [allEnrollments, filter]);

  const tabs: { key: CourseFilterTab; label: string }[] = [
    { key: "all", label: "All Courses" },
    { key: "active", label: "Active" },
    { key: "upcoming", label: "Upcoming" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="space-y-6">
      <StudentPageHeader
        title="My Courses"
        description="Access your active cohorts, schedules, and past enrolments."
        actions={
          <Link
            href="/student/courses"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-semibold"
          >
            <Compass className="w-3.5 h-3.5" />
            Explore Courses
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === tab.key
                ? "bg-[#2458CC] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={allEnrollments.length === 0 ? "No Enrolled Courses Yet" : "No courses match this filter"}
          description={
            allEnrollments.length === 0
              ? "Once your enrolment is verified or approved, your courses will appear here."
              : "Try switching tabs or explore new language courses."
          }
          action={
            <Link
              href="/student/courses"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2458CC] text-white text-xs font-semibold"
            >
              <Compass className="w-3.5 h-3.5" /> Explore Courses
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((enrollment) => (
            <EnrollmentCard key={enrollment.id} enrollment={enrollment} />
          ))}
        </div>
      )}
    </div>
  );
}
