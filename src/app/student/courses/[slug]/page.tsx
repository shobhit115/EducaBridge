"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShoppingBag, Loader2, AlertCircle, CheckCircle2, Calendar } from "lucide-react";
import { CourseDetails } from "@/features/courses/components/CourseDetails";
import { BatchSelector } from "@/features/batches/components/BatchSelector";
import type { CourseDTO } from "@/features/courses/types/course.types";
import type { BatchDTO } from "@/features/batches/types/batch.types";
import type { StudentEnrollmentDTO } from "@/features/enrollments/types/enrollment.types";

export default function StudentCourseDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();

  const [course, setCourse] = useState<CourseDTO | null>(null);
  const [batches, setBatches] = useState<BatchDTO[]>([]);
  const [activeEnrollments, setActiveEnrollments] = useState<StudentEnrollmentDTO[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoBooked, setDemoBooked] = useState(false);
  const [bookingDemo, setBookingDemo] = useState(false);

  const handleRequestDemo = async () => {
    if (!course) return;
    setBookingDemo(true);
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = meRes.ok ? await meRes.json() : null;
      const res = await fetch("/api/demo-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: meData?.user?.full_name || "Student",
          email: meData?.user?.email || "student@educabridgeacademy.com",
          preferredLanguage: course.language,
          notes: `Demo requested for course: ${course.title}`,
        }),
      });
      if (res.ok) setDemoBooked(true);
    } finally {
      setBookingDemo(false);
    }
  };

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [courseRes, myRes] = await Promise.all([
          fetch(`/api/courses/${encodeURIComponent(slug)}`),
          fetch("/api/student/my-courses"),
        ]);

        if (courseRes.ok) {
          const data = await courseRes.json();
          setCourse(data.course);
          const loadedBatches: BatchDTO[] = data.batches || [];
          setBatches(loadedBatches);
          const firstOpen = loadedBatches.find(
            (b) => b.status === "open" && b.availableSeats > 0
          );
          if (firstOpen) {
            setSelectedBatchId(firstOpen.id);
          }
        }

        if (myRes.ok) {
          const myData = await myRes.json();
          setActiveEnrollments(myData.active || []);
        }
      } catch (err) {
        console.error("Failed to load course details:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-base font-bold text-[#09265D]">Course not found or unavailable.</p>
        <Link href="/student/courses" className="text-xs font-semibold text-[#2458CC] underline">
          Explore Available Courses
        </Link>
      </div>
    );
  }

  const eligibleBatches = batches.filter(
    (b) => b.status === "open" && b.availableSeats > 0
  );
  const selectedBatch = batches.find((b) => b.id === selectedBatchId) || null;
  const totalFee =
    (selectedBatch?.price ?? course.basePrice) + (course.registrationFee ?? 0);

  const existingEnrollment = activeEnrollments.find(
    (e) => e.batchId === selectedBatchId
  );

  return (
    <div className="space-y-6">
      <Link
        href="/student/courses"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#09265D]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Explore Courses
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CourseDetails course={course} />
        </div>

        <aside className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-5 sticky top-24">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Course Fee</p>
              <p className="text-3xl font-black text-[#09265D]">
                ₹{totalFee.toLocaleString("en-IN")}
              </p>
              {course.registrationFee ? (
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Includes ₹{course.registrationFee.toLocaleString("en-IN")} registration fee
                </p>
              ) : null}
            </div>

            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#09265D]">Select an Available Batch</h2>
              <BatchSelector
                batches={batches}
                selectedBatchId={selectedBatchId}
                onSelect={setSelectedBatchId}
              />
            </div>

            {existingEnrollment ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Already Enrolled in this batch</span>
                </div>
                <Link
                  href={`/student/my-courses/${existingEnrollment.id}`}
                  className="w-full inline-flex items-center justify-center px-4 py-3 rounded-xl bg-[#09265D] text-white text-xs font-bold"
                >
                  Open Course Learning Page
                </Link>
              </div>
            ) : eligibleBatches.length === 0 ? (
              <div className="flex items-start gap-2 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Enrolment is currently unavailable because no open batches have seats remaining.
                </span>
              </div>
            ) : (
              <button
                type="button"
                disabled={!selectedBatchId}
                onClick={() =>
                  router.push(
                    `/student/checkout?courseId=${encodeURIComponent(course.id)}&batchId=${encodeURIComponent(selectedBatchId!)}`
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-semibold shadow-sm disabled:opacity-50 cursor-pointer transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Enrol Now / Buy Course</span>
              </button>
            )}

            <div className="pt-3 border-t border-slate-100">
              {demoBooked ? (
                <p className="text-xs font-semibold text-emerald-700 text-center">
                  Free demo requested! Our team will email your trial link shortly.
                </p>
              ) : (
                <button
                  type="button"
                  disabled={bookingDemo}
                  onClick={handleRequestDemo}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#09265D] cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#2458CC]" />
                  <span>{bookingDemo ? "Requesting Demo…" : "Book a Free Demo"}</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
