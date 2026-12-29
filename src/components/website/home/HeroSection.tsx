"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock, FileText, Users } from "lucide-react";

interface HeroLanguage {
  id: string;
  label: string;
  comingSoon?: boolean;
}

const HERO_LANGUAGES: HeroLanguage[] = [
  { id: "French", label: "French" },
  { id: "English", label: "English" },
  { id: "German", label: "German", comingSoon: true },
  { id: "Spanish", label: "Spanish", comingSoon: true },
];

/** Crisp cross-platform mini SVG flags (avoids letter fallbacks on Windows). */
function MiniFlag({ language }: { language: string }) {
  if (language === "French") {
    return (
      <svg viewBox="0 0 21 15" className="w-[18px] h-[13px] rounded-[2px] shrink-0 ring-1 ring-slate-200/80" aria-hidden="true">
        <rect width="7" height="15" x="0" fill="#1D4ED8" />
        <rect width="7" height="15" x="7" fill="#FFFFFF" />
        <rect width="7" height="15" x="14" fill="#DC2626" />
      </svg>
    );
  }
  if (language === "English") {
    return (
      <svg viewBox="0 0 21 15" className="w-[18px] h-[13px] rounded-[2px] shrink-0 ring-1 ring-slate-200/80" aria-hidden="true">
        <rect width="21" height="15" fill="#1E3A8A" />
        <path d="M0 0 L21 15 M21 0 L0 15" stroke="#FFFFFF" strokeWidth="3" />
        <path d="M0 0 L21 15 M21 0 L0 15" stroke="#DC2626" strokeWidth="1.2" />
        <path d="M10.5 0 V15 M0 7.5 H21" stroke="#FFFFFF" strokeWidth="4" />
        <path d="M10.5 0 V15 M0 7.5 H21" stroke="#DC2626" strokeWidth="2.2" />
      </svg>
    );
  }
  if (language === "German") {
    return (
      <svg viewBox="0 0 21 15" className="w-[18px] h-[13px] rounded-[2px] shrink-0 ring-1 ring-slate-200/80" aria-hidden="true">
        <rect width="21" height="5" y="0" fill="#18181B" />
        <rect width="21" height="5" y="5" fill="#DC2626" />
        <rect width="21" height="5" y="10" fill="#FACC15" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 21 15" className="w-[18px] h-[13px] rounded-[2px] shrink-0 ring-1 ring-slate-200/80" aria-hidden="true">
      <rect width="21" height="3.75" y="0" fill="#C60B1E" />
      <rect width="21" height="7.5" y="3.75" fill="#FFC400" />
      <rect width="21" height="3.75" y="11.25" fill="#C60B1E" />
      <rect width="2.4" height="3.2" x="4.5" y="5.9" rx="0.6" fill="#B45309" />
    </svg>
  );
}

export default function HeroSection() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = requestAnimationFrame(() => setIsMounted(true));
    return () => cancelAnimationFrame(timer);
  }, []);

  return (
    <section className="relative bg-white pt-6 pb-8 sm:pt-10 sm:pb-12 lg:pt-10 lg:pb-12 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Left Column: Headline, Actions, Highlights & Language Pills */}
          <div className="lg:col-span-6 xl:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left">
            {/* Headline matching reference */}
            <h1
              className={`font-black text-[#09265D] tracking-[-0.03em] leading-[1.2] sm:leading-[1.12] text-[clamp(1.95rem,1.3rem+3.3vw,3.85rem)] transition-all duration-700 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <span className="whitespace-nowrap">
                Say{" "}
                <span className="relative inline-block px-0.5 sm:pr-1 align-baseline">
                  <span
                    style={{ fontFamily: "var(--font-script), cursive" }}
                    className="inline-block px-1 -mx-1 font-bold text-[1.16em] leading-[0.95] text-transparent bg-clip-text bg-[linear-gradient(95deg,#2458CC_0%,#5B6FD6_45%,#E08B5E_100%)]"
                  >
                    Bonjour
                  </span>
                  {/* Hand-drawn underline stroke (positioned out of flow so wrapping stays aligned) */}
                  <svg
                    viewBox="0 0 180 14"
                    fill="none"
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-1 sm:-bottom-1.5 w-full h-2 sm:h-3 pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M3 10 Q88 2 177 8"
                      stroke="url(#eb-hero-underline)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="eb-hero-underline" x1="0" y1="0" x2="180" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#2458CC" />
                        <stop offset="60%" stopColor="#7C85DC" />
                        <stop offset="100%" stopColor="#E69A72" />
                      </linearGradient>
                    </defs>
                  </svg>
                  {/* Playful curved arrow flick (desktop/tablet) */}
                  <svg
                    viewBox="0 0 42 28"
                    fill="none"
                    aria-hidden="true"
                    className="hidden sm:block absolute -top-5 -right-7 w-9 h-6 text-[#2458CC]"
                  >
                    <path
                      d="M3 24 C11 10 24 6 38 11"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M31 5 L39 11 L30 16"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>{" "}
                to
              </span>
              <br />
              your next chapter.
            </h1>

            {/* Subtitle */}
            <p
              className={`mt-4 sm:mt-5 text-sm sm:text-base lg:text-[17px] text-slate-600 max-w-md leading-relaxed transition-all duration-700 delay-100 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              Live small-group classes in French, English, German and Spanish,
              5 days a week.
            </p>

            {/* Primary & Secondary CTAs */}
            <div
              className={`mt-6 w-full sm:w-auto flex flex-col sm:flex-row items-center gap-3 sm:gap-3.5 transition-all duration-700 delay-150 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <Link
                href="/contact?tab=demo"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#1F56D1] hover:bg-[#1743AA] text-white text-sm sm:text-[15px] font-bold shadow-sm transition-all active:scale-[0.98]"
              >
                <span>Book Free Demo</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>

              <Link
                href="/courses"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-2.5 sm:py-3.5 rounded-full sm:border sm:border-slate-200 sm:bg-white sm:hover:bg-slate-50 sm:hover:border-slate-300 text-[#1F56D1] sm:text-[#09265D] text-sm sm:text-[15px] font-bold transition-colors"
              >
                Explore Courses
              </Link>
            </div>

            {/* Inline Class Highlights (Desktop position: above pills) */}
            <ul
              className={`hidden sm:flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1.5 mt-5 text-[13px] font-medium text-slate-500 transition-all duration-700 delay-200 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-3"
              }`}
            >
              <li className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span>Up to 10 per batch</span>
              </li>
              <li aria-hidden="true" className="text-slate-300">·</li>
              <li className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>1.5 hr live classes</span>
              </li>
              <li aria-hidden="true" className="text-slate-300">·</li>
              <li className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>Exam prep</span>
              </li>
            </ul>

            {/* 4 Language Pill Buttons */}
            <div
              className={`mt-5 sm:mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-2.5 transition-all duration-700 delay-300 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              {HERO_LANGUAGES.map((lang) => (
                <Link
                  key={lang.id}
                  href={`/courses?language=${encodeURIComponent(lang.id)}`}
                  className="relative inline-flex items-center gap-2 px-4 py-2 sm:py-2.5 rounded-full sm:rounded-xl bg-white text-xs sm:text-sm font-bold text-[#09265D] border border-slate-200 hover:border-[#1F56D1]/50 transition-all hover:-translate-y-0.5 hover:shadow-sm"
                >
                  {lang.comingSoon && (
                    <span className="hidden sm:inline-block absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-100 border border-slate-200/80 px-1.5 py-px text-[9px] font-bold text-slate-500 leading-none">
                      Coming Soon
                    </span>
                  )}
                  <MiniFlag language={lang.id} />
                  <span>
                    {lang.label}
                    {lang.comingSoon && (
                      <span className="sm:hidden font-semibold text-slate-500">
                        {" "}
                        (Soon)
                      </span>
                    )}
                  </span>
                </Link>
              ))}
            </div>

            {/* Inline Class Highlights (Mobile position: below language pills) */}
            <ul className="flex sm:hidden flex-wrap items-center justify-center gap-x-2.5 gap-y-1 mt-5 text-xs font-medium text-slate-500">
              <li className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span>Up to 10 per batch</span>
              </li>
              <li aria-hidden="true" className="text-slate-300">·</li>
              <span>1.5 hr live classes</span>
              <li aria-hidden="true" className="text-slate-300">·</li>
              <span>Exam prep</span>
            </ul>
          </div>

          {/* Right Column: Seamless Isometric Bridge Hero Illustration */}
          <div
            className={`lg:col-span-6 xl:col-span-7 flex items-center justify-center lg:justify-end transition-all duration-1000 delay-150 ease-out ${
              isMounted
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-[0.98]"
            }`}
          >
            <div className="w-full max-w-[740px]">
              <Image
                src="/images/hero-image.webp"
                alt="Student crossing a bridge of greetings toward European landmarks"
                width={1075}
                height={605}
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="w-full h-auto object-contain block"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
