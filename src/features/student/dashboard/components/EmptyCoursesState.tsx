"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Compass, Globe2, Calendar, ArrowRight, X, Loader2, CheckCircle2 } from "lucide-react";
import type { CourseDTO } from "@/features/courses/types/course.types";
import { CourseCard } from "@/features/courses/components/CourseCard";

interface EmptyCoursesStateProps {
  studentName: string;
  studentEmail: string;
  featuredCourses: CourseDTO[];
}

const LANGUAGES = ["English", "French", "German", "Spanish"];

export function EmptyCoursesState({
  studentName,
  studentEmail,
  featuredCourses,
}: EmptyCoursesStateProps) {
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoLanguage, setDemoLanguage] = useState("French");
  const [demoSlot, setDemoSlot] = useState("Weekday Evening (6–8 PM IST)");
  const [demoNotes, setDemoNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleBookDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/demo-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: studentName,
          email: studentEmail,
          preferredLanguage: demoLanguage,
          preferredSlot: demoSlot,
          notes: demoNotes,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Empty State */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-10 shadow-2xs text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </div>
        <div className="space-y-2 max-w-lg mx-auto">
          <h2 className="text-xl sm:text-2xl font-bold text-[#09265D]">
            Your learning journey starts here!
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            You haven&apos;t enrolled in any courses yet. Explore our live small-cohort language
            programmes and find the right course for your goals.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/student/courses"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            <span>Explore Courses</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setShowDemoModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#09265D] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-[#2458CC]" />
            <span>Book Free Demo</span>
          </button>
        </div>
      </div>

      {/* Browse Languages */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-[#09265D]">Browse Languages</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {LANGUAGES.map((lang) => (
            <Link
              key={lang}
              href={`/student/courses?language=${encodeURIComponent(lang)}`}
              className="bg-white rounded-xl border border-slate-200/80 p-4 hover:border-[#2458CC]/40 hover:bg-[#F2F6FF]/50 transition-colors flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-lg bg-[#F2F6FF] text-[#2458CC] flex items-center justify-center shrink-0">
                <Globe2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#09265D]">{lang}</p>
                <p className="text-[11px] text-slate-500">View courses</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Featured Published Courses */}
      {featuredCourses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#09265D]">Featured Courses</h3>
            <Link
              href="/student/courses"
              className="text-xs font-semibold text-[#2458CC] hover:text-[#09265D]"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                href={`/student/courses/${course.slug}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Free Demo Modal */}
      {showDemoModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#09265D]">Book a Free Live Demo</h3>
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-[#09265D]">Demo Request Submitted!</p>
                <p className="text-xs text-slate-500">
                  Our academic team will reach out to {studentEmail} with your trial session link.
                </p>
              </div>
            ) : (
              <form onSubmit={handleBookDemo} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Language</label>
                  <select
                    value={demoLanguage}
                    onChange={(e) => setDemoLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Preferred Slot</label>
                  <input
                    type="text"
                    value={demoSlot}
                    onChange={(e) => setDemoSlot(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Goals / Notes</label>
                  <textarea
                    rows={3}
                    value={demoNotes}
                    onChange={(e) => setDemoNotes(e.target.value)}
                    placeholder="e.g., Preparing for DELF B1 in 3 months"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Demo Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
