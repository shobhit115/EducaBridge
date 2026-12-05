"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { StudentDashboardPayload } from "@/features/student/types/student.types";
import { DashboardSkeleton } from "@/components/student/shared/LoadingSkeleton";
import { StudentWelcome } from "@/features/student/dashboard/components/StudentWelcome";
import { StudentStats } from "@/features/student/dashboard/components/StudentStats";
import { EmptyCoursesState } from "@/features/student/dashboard/components/EmptyCoursesState";
import { SingleCourseHero } from "@/features/student/dashboard/components/SingleCourseHero";
import { MyLearningSection } from "@/features/student/dashboard/components/MyLearningSection";
import { UpcomingClasses } from "@/features/student/dashboard/components/UpcomingClasses";
import { RecentAssignments } from "@/features/student/dashboard/components/RecentAssignments";
import { StudentAnnouncements } from "@/features/student/dashboard/components/StudentAnnouncements";

export default function StudentDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<StudentDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/student/dashboard");
        if (res.status === 401) {
          router.replace("/signin");
          return;
        }
        const json = await res.json();
        if (json.redirect) {
          router.replace(json.redirect);
          return;
        }
        setData(json);
      } catch (err) {
        console.error("Failed to load student dashboard:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  if (loading || !data) {
    return <DashboardSkeleton />;
  }

  const activeCount = data.activeEnrollments.length;

  return (
    <div className="space-y-6">
      <StudentWelcome profile={data.profile} />

      <StudentStats stats={data.stats} />

      {/* CASE 1: 0 Active Courses */}
      {activeCount === 0 && (
        <EmptyCoursesState
          studentName={data.profile.fullName}
          studentEmail={data.profile.email}
          featuredCourses={data.featuredCourses}
        />
      )}

      {/* CASE 2: 1 Active Course */}
      {activeCount === 1 && (
        <div className="space-y-6">
          <SingleCourseHero enrollment={data.activeEnrollments[0]} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <UpcomingClasses classes={data.upcomingClasses} />
            </div>
            <div className="space-y-6">
              <RecentAssignments assignments={data.pendingAssignments} />
              <StudentAnnouncements announcements={data.announcements} />
            </div>
          </div>
        </div>
      )}

      {/* CASE 3: 2+ Active Courses */}
      {activeCount > 1 && (
        <div className="space-y-6">
          <MyLearningSection enrollments={data.activeEnrollments} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <UpcomingClasses classes={data.upcomingClasses} />
            </div>
            <div className="space-y-6">
              <RecentAssignments assignments={data.pendingAssignments} />
              <StudentAnnouncements announcements={data.announcements} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
