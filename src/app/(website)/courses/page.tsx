import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import { listCourses } from "@/features/courses/services/course.service";
import PublicCoursesCatalog from "./PublicCoursesCatalog";
import RevealPart from "./RevealPart";
import BridgeOverSeaSection from "@/components/website/home/BridgeOverSeaSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Courses | EducaBridge Academy",
  description:
    "Browse live online language courses at EducaBridge Academy across French, English, German, and Spanish. View syllabus, batches, and availability.",
};

export default async function CoursesPage() {
  let courses: Awaited<ReturnType<typeof listCourses>>["courses"] = [];
  let loadError = false;

  try {
    const result = await listCourses(
      { limit: 50, page: 1 },
      { includeUnpublished: false, includeComingSoon: true }
    );
    courses = result.courses;
  } catch (err) {
    console.error("Failed to load public courses:", err);
    loadError = true;
  }

  return (
    <div className="bg-white overflow-x-clip">
      {/* Clean Header Banner */}
      <section className="relative bg-[#1953d1] text-white pt-10 pb-20 sm:pt-14 sm:pb-24 overflow-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-white/10 blur-3xl"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <RevealPart immediate variant="fade-up" delay={0}>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-200 mb-3">
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
                <span className="text-blue-300/60">/</span>
                <span className="text-white font-bold">Courses</span>
              </div>
            </RevealPart>

            <RevealPart immediate variant="fade-up" delay={60}>
              <h1 className="font-black text-white tracking-tight leading-tight text-[clamp(2rem,1.4rem+2.5vw,3rem)]">
                Our Language Courses
              </h1>
            </RevealPart>

            <RevealPart immediate variant="fade-up" delay={120}>
              <p className="mt-3 text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
                Explore available and upcoming live cohort courses. View full
                syllabus and batch details anytime — sign in when you&apos;re
                ready to enroll.
              </p>
            </RevealPart>
          </div>
        </div>

        {/* Bottom Wave */}
        <div
          aria-hidden="true"
          className="absolute -bottom-[1px] inset-x-0 w-full overflow-hidden leading-none z-10 pointer-events-none"
        >
          <svg
            className="w-full h-10 sm:h-14 block min-w-[700px]"
            viewBox="0 24 150 28"
            preserveAspectRatio="none"
          >
            <defs>
              <path
                id="courses-wave"
                d="M-160 44c30 0 58-18 88-18s 58 18 88 18 58-18 88-18 58 18 88 18 v44h-352z"
              />
            </defs>
            <use
              href="#courses-wave"
              x="48"
              y="7"
              fill="#FFFFFF"
              className="wave-layer-4"
            />
          </svg>
        </div>
      </section>

      {/* Database-Backed Course Catalog */}
      <section className="py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {loadError ? (
          <div className="py-16 text-center rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
            <h2 className="text-base font-bold text-[#09265D]">
              Unable to load courses right now
            </h2>
            <p className="text-sm text-slate-600">
              Please refresh the page in a moment or contact us for course details.
            </p>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="py-16 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
              </div>
            }
          >
            <PublicCoursesCatalog courses={courses} />
          </Suspense>
        )}
      </section>

      {/* Simple Bottom CTA */}
      <section className="py-10 sm:py-14 bg-white text-center">
        <div className="max-w-2xl mx-auto px-4 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-black text-[#09265D] tracking-tight">
            Not sure which level fits you best?
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Reach out to our team to book a free demo class and get guidance on
            the right cohort.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2458CC] hover:bg-[#09265D] text-white font-bold text-sm transition-colors"
            >
              <span>Book a Free Demo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/signin"
              className="inline-flex items-center px-6 py-3 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-[#09265D] font-bold text-sm transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      <BridgeOverSeaSection blendToDeep />
    </div>
  );
}
