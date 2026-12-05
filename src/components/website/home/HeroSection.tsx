"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import FeatureCards from "./FeatureCards";

export default function HeroSection() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = requestAnimationFrame(() => setIsMounted(true));
    return () => cancelAnimationFrame(timer);
  }, []);

  return (
    <section className="relative pt-10 pb-14 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20 bg-gradient-to-b from-[#F4F8FF] via-[#FAFCFF] to-white overflow-hidden">
      <style jsx>{`
        @keyframes floatGentle {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-7px);
          }
        }
        @keyframes dashFlow {
          0% {
            stroke-dashoffset: 380;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }
        @keyframes orbitSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes pulseRing {
          0%,
          100% {
            opacity: 0.35;
            transform: scale(1);
          }
          50% {
            opacity: 0.85;
            transform: scale(1.18);
          }
        }
        .animate-float-1 {
          animation: floatGentle 6s ease-in-out infinite;
        }
        .animate-float-2 {
          animation: floatGentle 6.5s ease-in-out 1.4s infinite;
        }
        .animate-float-3 {
          animation: floatGentle 5.8s ease-in-out 0.7s infinite;
        }
        .animate-bridge-flow {
          stroke-dasharray: 56 324;
          animation: dashFlow 4.2s linear infinite;
        }
        .animate-orbit-slow {
          transform-origin: 280px 230px;
          animation: orbitSpin 50s linear infinite;
        }
        .animate-node-pulse {
          transform-box: fill-box;
          transform-origin: center;
          animation: pulseRing 3.2s ease-in-out infinite;
        }
      `}</style>

      {/* Minimal Architectural Dot Grid + Soft Ambient Glow */}
      <div
        className="absolute inset-0 pointer-events-none -z-10"
        aria-hidden="true"
      >
        <div
          className="absolute inset-0 opacity-[0.45]"
          style={{
            backgroundImage:
              "radial-gradient(#CBD5E1 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage:
              "radial-gradient(ellipse 75% 65% at 50% 35%, #000 40%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 75% 65% at 50% 35%, #000 40%, transparent 100%)",
          }}
        />
        <div className="absolute -top-24 right-1/4 w-[30rem] h-[30rem] bg-blue-200/25 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: Clean, Focused Messaging */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            {/* Minimal Eyebrow Badge */}
            <div
              className={`transition-all duration-700 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-blue-100 shadow-sm text-xs sm:text-sm font-semibold text-[#09265D]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2458CC] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2458CC]" />
                </span>
                <span>Empowering Next-Gen Learners</span>
              </div>
            </div>

            {/* Headline */}
            <h1
              className={`text-4xl sm:text-5xl lg:text-[52px] font-extrabold text-[#09265D] tracking-[-0.025em] leading-[1.12] transition-all duration-700 delay-100 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-5"
              }`}
            >
              Bridge Your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2458CC] to-[#3B82F6]">
                Learning Journey
              </span>{" "}
              with EducaBridge
            </h1>

            {/* Subtitle */}
            <p
              className={`text-base sm:text-lg text-slate-600 max-w-xl mx-auto lg:mx-0 leading-relaxed transition-all duration-700 delay-200 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-5"
              }`}
            >
              <span className="font-semibold text-[#09265D]">
                Learn &middot; Practice &middot; Grow
              </span>{" "}
              &mdash; structured mentorship and interactive courses built for a
              brighter future.
            </p>

            {/* CTA Buttons */}
            <div
              className={`flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2 transition-all duration-700 delay-300 ease-out ${
                isMounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-5"
              }`}
            >
              <Link
                href="/courses"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#2458CC] hover:bg-[#1b45a6] text-white text-sm sm:text-base font-semibold shadow-md shadow-blue-600/20 hover:shadow-lg hover:shadow-blue-600/25 hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.98]"
              >
                <span>Explore Courses</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>

              <Link
                href="/about"
                className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white hover:bg-slate-50 text-[#09265D] border border-slate-200 hover:border-blue-200 text-sm sm:text-base font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                About Us
              </Link>
            </div>
          </div>

          {/* Right Column: Custom Animated Knowledge Bridge SVG */}
          <div
            className={`lg:col-span-6 flex items-center justify-center transition-all duration-1000 delay-200 ease-out ${
              isMounted
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-6 scale-95"
            }`}
          >
            <div className="w-full max-w-[540px] mx-auto select-none">
              <svg
                viewBox="0 0 560 440"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Animated architectural bridge connecting Learn, Practice, and Grow milestones at EducaBridge Academy"
                className="w-full h-auto overflow-visible"
              >
                <defs>
                  {/* Soft Radial Backdrop */}
                  <radialGradient id="coreHalo" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.65" />
                    <stop offset="70%" stopColor="#EFF6FF" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </radialGradient>

                  {/* Bridge Arch Gradient */}
                  <linearGradient
                    id="bridgeGradient"
                    x1="80"
                    y1="250"
                    x2="480"
                    y2="250"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#09265D" />
                    <stop offset="50%" stopColor="#2458CC" />
                    <stop offset="100%" stopColor="#3B82F6" />
                  </linearGradient>

                  {/* Animated Energy Pulse Gradient */}
                  <linearGradient
                    id="pulseGradient"
                    x1="120"
                    y1="160"
                    x2="440"
                    y2="160"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="50%" stopColor="#60A5FA" />
                    <stop offset="100%" stopColor="#2458CC" />
                  </linearGradient>

                  {/* Subtle Elevation Shadow for Milestone Cards */}
                  <filter
                    id="cardShadow"
                    x="-15%"
                    y="-15%"
                    width="130%"
                    height="140%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="10"
                      stdDeviation="12"
                      floodColor="#09265D"
                      floodOpacity="0.07"
                    />
                  </filter>
                </defs>

                {/* Ambient Backdrop & Subtle Orbital Ring */}
                <circle cx="280" cy="225" r="190" fill="url(#coreHalo)" />
                <circle
                  cx="280"
                  cy="225"
                  r="168"
                  stroke="#2458CC"
                  strokeOpacity="0.14"
                  strokeWidth="1.25"
                  strokeDasharray="5 7"
                  className="animate-orbit-slow"
                />

                {/* Upper Trajectory Arc (Foundation to Mastery) */}
                <path
                  d="M 120 198 Q 280 105 440 198"
                  stroke="#BFDBFE"
                  strokeWidth="2"
                  strokeDasharray="4 6"
                  strokeLinecap="round"
                />
                {/* Animated Luminous Progress Pulse Along Trajectory */}
                <path
                  d="M 120 198 Q 280 105 440 198"
                  stroke="url(#pulseGradient)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="animate-bridge-flow"
                />

                {/* Architectural Suspension Bridge Structure */}
                <g>
                  {/* Vertical Suspender Cables */}
                  <line
                    x1="160"
                    y1="232"
                    x2="160"
                    y2="258"
                    stroke="#93C5FD"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="200"
                    y1="243"
                    x2="200"
                    y2="258"
                    stroke="#93C5FD"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="240"
                    y1="249"
                    x2="240"
                    y2="258"
                    stroke="#93C5FD"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="280"
                    y1="251"
                    x2="280"
                    y2="258"
                    stroke="#93C5FD"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="320"
                    y1="249"
                    x2="320"
                    y2="258"
                    stroke="#93C5FD"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="360"
                    y1="243"
                    x2="360"
                    y2="258"
                    stroke="#93C5FD"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="400"
                    y1="232"
                    x2="400"
                    y2="258"
                    stroke="#93C5FD"
                    strokeWidth="1.5"
                  />

                  {/* Main Catenary Suspension Cable */}
                  <path
                    d="M 74 258 Q 100 246 120 214 Q 280 288 440 214 Q 460 246 486 258"
                    stroke="url(#bridgeGradient)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Bridge Deck */}
                  <line
                    x1="68"
                    y1="258"
                    x2="492"
                    y2="258"
                    stroke="#09265D"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <line
                    x1="96"
                    y1="264"
                    x2="464"
                    y2="264"
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />

                  {/* Left Pylon (Start / Foundation) */}
                  <rect
                    x="116"
                    y="208"
                    width="8"
                    height="72"
                    rx="4"
                    fill="#09265D"
                  />
                  <circle
                    cx="120"
                    cy="202"
                    r="10"
                    fill="#3B82F6"
                    fillOpacity="0.2"
                    className="animate-node-pulse"
                  />
                  <circle
                    cx="120"
                    cy="202"
                    r="5"
                    fill="#2458CC"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />

                  {/* Right Pylon (Destination / Mastery) */}
                  <rect
                    x="436"
                    y="208"
                    width="8"
                    height="72"
                    rx="4"
                    fill="#2458CC"
                  />
                  <circle
                    cx="440"
                    cy="202"
                    r="10"
                    fill="#3B82F6"
                    fillOpacity="0.25"
                    className="animate-node-pulse"
                  />
                  <circle
                    cx="440"
                    cy="202"
                    r="5"
                    fill="#09265D"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </g>

                {/* Floating Milestone 1: LEARN (Bottom-Left) */}
                <g className="animate-float-1" filter="url(#cardShadow)">
                  <rect
                    x="44"
                    y="296"
                    width="152"
                    height="56"
                    rx="14"
                    fill="#FFFFFF"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <rect
                    x="56"
                    y="308"
                    width="32"
                    height="32"
                    rx="9"
                    fill="#EFF6FF"
                  />
                  {/* Minimal Open Book Icon */}
                  <path
                    d="M65 319C67.5 318 70 318.5 72 320C74 318.5 76.5 318 79 319V329C76.5 328 74 328.5 72 330C70 328.5 67.5 328 65 329V319Z"
                    stroke="#2458CC"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text
                    x="98"
                    y="321"
                    fill="#09265D"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    01 &middot; Learn
                  </text>
                  <text
                    x="98"
                    y="336"
                    fill="#64748B"
                    fontSize="10.5"
                    fontWeight="500"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    Core Foundations
                  </text>
                </g>

                {/* Floating Milestone 2: PRACTICE (Top-Center Apex) */}
                <g className="animate-float-2" filter="url(#cardShadow)">
                  <rect
                    x="198"
                    y="58"
                    width="164"
                    height="56"
                    rx="14"
                    fill="#FFFFFF"
                    stroke="#DBEAFE"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="210"
                    y="70"
                    width="32"
                    height="32"
                    rx="9"
                    fill="#2458CC"
                  />
                  {/* Minimal Spark / Mentor Icon */}
                  <path
                    d="M226 78L227.8 83.2L233 85L227.8 86.8L226 92L224.2 86.8L219 85L224.2 83.2L226 78Z"
                    stroke="#FFFFFF"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text
                    x="252"
                    y="83"
                    fill="#09265D"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    02 &middot; Practice
                  </text>
                  <text
                    x="252"
                    y="98"
                    fill="#64748B"
                    fontSize="10.5"
                    fontWeight="500"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    Guided Mentorship
                  </text>
                </g>

                {/* Floating Milestone 3: GROW (Bottom-Right) */}
                <g className="animate-float-3" filter="url(#cardShadow)">
                  <rect
                    x="364"
                    y="296"
                    width="152"
                    height="56"
                    rx="14"
                    fill="#FFFFFF"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <rect
                    x="376"
                    y="308"
                    width="32"
                    height="32"
                    rx="9"
                    fill="#EFF6FF"
                  />
                  {/* Minimal Growth Trend Icon */}
                  <path
                    d="M385 328L390 323L393.5 326.5L399 320M399 320H394.5M399 320V324.5"
                    stroke="#2458CC"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text
                    x="418"
                    y="321"
                    fill="#09265D"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    03 &middot; Grow
                  </text>
                  <text
                    x="418"
                    y="336"
                    fill="#64748B"
                    fontSize="10.5"
                    fontWeight="500"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    Career Mastery
                  </text>
                </g>

                {/* Subtle Minimal Accent Dots */}
                <circle cx="152" cy="128" r="3.5" fill="#93C5FD" />
                <circle cx="412" cy="124" r="4" fill="#BFDBFE" />
                <circle cx="280" cy="340" r="3" fill="#CBD5E1" />
              </svg>
            </div>
          </div>
        </div>

        {/* Feature Cards */}
        <div
          className={`mt-12 lg:mt-16 transition-all duration-700 delay-500 ease-out ${
            isMounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <FeatureCards />
        </div>
      </div>
    </section>
  );
}