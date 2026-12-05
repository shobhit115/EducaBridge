"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import FeatureCards from "./FeatureCards";

/* Soft, muted palette. One tone per language, used on bunting, bubbles and dots. */
const TONES = ["#E7A59A", "#F0CD8E", "#8FC9B6", "#8EA9E6"];

const BUBBLES = [
  { x: 196, tone: TONES[3], delay: 0 },
  { x: 268, tone: TONES[0], delay: 2.2 },
  { x: 340, tone: TONES[1], delay: 4.4 },
  { x: 412, tone: TONES[2], delay: 6.6 },
];

/* Bunting hangs from the string M130 312 Q300 366 470 312 */
const FLAGS = [
  [164, 321.7], [198, 329.3], [232, 334.7], [266, 337.9], [300, 339],
  [334, 337.9], [368, 334.7], [402, 329.3], [436, 321.7],
];

const CLOUDS = [
  { x: 150, y: 128, s: 1, a: 26, d: 0 },
  { x: 410, y: 98, s: 0.8, a: 22, d: -7 },
  { x: 300, y: 188, s: 0.6, a: 18, d: -12 },
];

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

const par = (x: number, y: number): CSSVars => ({
  transform: `translate(calc(var(--px, 0) * ${x}px), calc(var(--py, 0) * ${y}px))`,
  transition: "transform 400ms ease-out",
});

export default function HeroSection() {
  const [isMounted, setIsMounted] = useState(false);
  const [motion, setMotion] = useState(true);
  const artRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = requestAnimationFrame(() => setIsMounted(true));
    return () => cancelAnimationFrame(timer);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!motion || e.pointerType === "touch" || !artRef.current) return;
    const r = artRef.current.getBoundingClientRect();
    artRef.current.style.setProperty("--px", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
    artRef.current.style.setProperty("--py", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
  };

  const onLeave = () => {
    if (!artRef.current) return;
    artRef.current.style.setProperty("--px", "0");
    artRef.current.style.setProperty("--py", "0");
  };

  return (
    <section className="relative pt-10 pb-14 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20 bg-gradient-to-b from-[#F4F8FF] via-[#FAFCFF] to-white overflow-hidden">
      <style jsx>{`
        @keyframes ebDraw {
          from { stroke-dashoffset: 1; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes ebPop {
          from { opacity: 0; transform: scale(0.3); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes ebSway {
          0%, 100% { transform: rotate(-8deg); }
          50% { transform: rotate(8deg); }
        }
        @keyframes ebReed {
          0%, 100% { transform: rotate(-3deg); }
          50% { transform: rotate(3deg); }
        }
        @keyframes ebLift {
          0% { opacity: 0; transform: translateY(0) scale(0.6); }
          15% { opacity: 1; transform: translateY(-12px) scale(1); }
          80% { opacity: 1; }
          100% { opacity: 0; transform: translateY(-120px) scale(1); }
        }
        @keyframes ebType {
          0%, 70%, 100% { opacity: 0.3; }
          35% { opacity: 1; }
        }
        @keyframes ebDash {
          to { stroke-dashoffset: -48; }
        }
        @keyframes ebShimmer {
          0%, 100% { transform: scaleX(1); opacity: 0.8; }
          50% { transform: scaleX(0.65); opacity: 0.4; }
        }
        @keyframes ebBreathe {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.08); opacity: 1; }
        }
        @keyframes ebDrift {
          from { transform: translateX(calc(var(--a, 30px) * -1)); }
          to { transform: translateX(var(--a, 30px)); }
        }
        @keyframes ebBob {
          0%, 100% { transform: translateY(0) rotate(-2deg); }
          50% { transform: translateY(2px) rotate(2deg); }
        }
        @keyframes ebRing {
          0% { transform: scale(1); opacity: 0.7; }
          100% { transform: scale(3); opacity: 0; }
        }
        @keyframes ebFlap {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.4); }
        }

        .string {
          stroke-dasharray: 1;
          stroke-dashoffset: 0;
          animation: ebDraw 1.4s cubic-bezier(0.3, 0.7, 0.2, 1) 0.2s both;
        }
        .flag {
          transform-box: fill-box;
          transform-origin: 50% 0;
          animation:
            ebPop 0.5s cubic-bezier(0.2, 1.3, 0.4, 1) var(--d) both,
            ebSway 3.4s ease-in-out calc(var(--d) + 0.5s) infinite;
        }
        .lift {
          animation: ebLift 8.8s ease-out var(--l) infinite both;
        }
        .type {
          animation: ebType 1.6s ease-in-out var(--t) infinite;
        }
        .wave {
          stroke-dasharray: 26 20;
          animation: ebDash 8s linear infinite;
        }
        .shimmer {
          transform-box: fill-box;
          transform-origin: center;
          animation: ebShimmer 4s ease-in-out var(--s) infinite;
        }
        .breathe {
          transform-box: fill-box;
          transform-origin: center;
          animation: ebBreathe 8s ease-in-out infinite;
        }
        .drift {
          animation: ebDrift var(--dur, 16s) ease-in-out var(--d, 0s) infinite alternate;
        }
        .bob {
          transform-box: fill-box;
          transform-origin: center;
          animation: ebBob 3.6s ease-in-out infinite;
        }
        .lamp-ring {
          transform-box: fill-box;
          transform-origin: center;
          animation: ebRing 3s ease-out infinite;
        }
        .reed {
          transform-box: fill-box;
          transform-origin: 50% 100%;
          animation: ebReed 4.5s ease-in-out var(--w) infinite;
        }
        .wing {
          transform-box: fill-box;
          transform-origin: 50% 100%;
          animation: ebFlap 0.7s ease-in-out infinite;
        }
        @keyframes pulseRing {
          0%, 100% { opacity: 0.35; transform: scale(1); }
          50% { opacity: 0.85; transform: scale(1.18); }
        }

        @media (prefers-reduced-motion: reduce) {
          .art :global(*) {
            animation: none !important;
          }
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

          {/* Right Column: The bridge in an arched window */}
          <div
            className={`lg:col-span-6 flex items-center justify-center transition-all duration-1000 delay-200 ease-out ${
              isMounted
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-6 scale-95"
            }`}
          >
            <div
              ref={artRef}
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              className="art w-full max-w-[540px] mx-auto select-none"
            >
              <svg
                viewBox="0 0 600 560"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Illustration of a stone bridge hung with colourful bunting, seen through an arched window. Speech bubbles drift up from the bridge, a paper boat floats below and birds cross the sky."
                className="w-full h-auto overflow-visible"
              >
                <defs>
                  <clipPath id="eb-arch">
                    <path d="M 90 520 V 250 A 210 210 0 0 1 510 250 V 520 Z" />
                  </clipPath>
                  <linearGradient id="eb-sky" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="430">
                    <stop offset="0" stopColor="#D3E2F6" />
                    <stop offset="0.6" stopColor="#E9F0FA" />
                    <stop offset="1" stopColor="#F8EEE3" />
                  </linearGradient>
                  <radialGradient id="eb-sun" cx="50%" cy="50%" r="50%">
                    <stop offset="0" stopColor="#FCE6C6" />
                    <stop offset="1" stopColor="#F2C99B" />
                  </radialGradient>
                  <linearGradient id="eb-water" gradientUnits="userSpaceOnUse" x1="0" y1="430" x2="0" y2="520">
                    <stop offset="0" stopColor="#BCD0EF" />
                    <stop offset="1" stopColor="#E3ECF8" />
                  </linearGradient>
                  <linearGradient id="eb-refl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#1B3F86" stopOpacity="0.22" />
                    <stop offset="1" stopColor="#1B3F86" stopOpacity="0" />
                  </linearGradient>
                  <filter id="eb-soft" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#09265D" floodOpacity="0.12" />
                  </filter>
                </defs>

                {/* Soft ground shadow and outer dashed arch */}
                <ellipse cx="300" cy="528" rx="236" ry="10" fill="#09265D" fillOpacity="0.07" />
                <path d="M 74 520 V 250 A 226 226 0 0 1 526 250 V 520" stroke="#2458CC" strokeOpacity="0.28" strokeWidth="1.25" strokeDasharray="2 8" strokeLinecap="round" />
                {motion && (
                  <g>
                    <circle r="6" fill="#8EA9E6" fillOpacity="0.3" />
                    <circle r="2.6" fill="#8EA9E6" />
                    <animateMotion dur="14s" repeatCount="indefinite" path="M 74 520 V 250 A 226 226 0 0 1 526 250 V 520" />
                  </g>
                )}

                {/* The window */}
                <g filter="url(#eb-soft)">
                  <path d="M 90 520 V 250 A 210 210 0 0 1 510 250 V 520 Z" fill="#E9F0FA" />
                </g>

                <g clipPath="url(#eb-arch)">
                  <rect x="60" y="30" width="480" height="404" fill="url(#eb-sky)" />

                  {/* Low sun behind the hills */}
                  <g style={par(-3, -2)}>
                    <circle className="breathe" cx="352" cy="292" r="74" fill="#F6D5AE" fillOpacity="0.35" />
                    <circle cx="352" cy="292" r="42" fill="url(#eb-sun)" />
                  </g>

                  {/* Paper-cut clouds */}
                  <g style={par(-6, -3)}>
                    {CLOUDS.map((c, i) => (
                      <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.s})`}>
                        <g className="drift" style={{ "--a": `${c.a}px`, "--d": `${c.d}s`, "--dur": `${15 + i * 3}s` } as CSSVars}>
                          <rect x="-40" y="-8" width="80" height="16" rx="8" fill="#FFFFFF" fillOpacity="0.9" />
                          <circle cx="-12" cy="-10" r="12" fill="#FFFFFF" fillOpacity="0.9" />
                          <circle cx="10" cy="-14" r="15" fill="#FFFFFF" fillOpacity="0.9" />
                        </g>
                      </g>
                    ))}
                  </g>

                  {/* Layered hills */}
                  <g style={par(-5, -2)}>
                    <path d="M 40 350 Q 130 296 210 330 T 350 322 T 560 338 V 440 H 40 Z" fill="#C5D5EF" />
                  </g>
                  <g style={par(-2, -1)}>
                    <path d="M 40 392 Q 150 350 240 380 T 400 372 T 560 384 V 440 H 40 Z" fill="#A8BEE6" />
                  </g>

                  {/* Water */}
                  <rect x="60" y="430" width="480" height="100" fill="url(#eb-water)" />
                  <rect x="90" y="432" width="420" height="46" fill="url(#eb-refl)" />
                  {[[56, 438, 0], [40, 448, 0.6], [26, 459, 1.2]].map(([w, y, d], i) => (
                    <rect key={i} className="shimmer" x={352 - w / 2} y={y} width={w} height="3" rx="1.5" fill="#F6D5AE" style={{ "--s": `${d}s` } as CSSVars} />
                  ))}
                  {[452, 470, 488, 506].map((y, i) => (
                    <line key={y} className="wave" x1="60" y1={y} x2="540" y2={y} stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" style={{ animationDelay: `${-i * 2}s` }} />
                  ))}

                  {/* Paper boat */}
                  <g transform="translate(250 472)">
                    <g className="drift" style={{ "--a": "46px", "--dur": "20s" } as CSSVars}>
                      <g className="bob">
                        <path d="M -14 0 H 14 L 9 7 H -9 Z" fill="#FFFFFF" stroke="#09265D" strokeOpacity="0.5" strokeWidth="1" />
                        <line x1="0" y1="0" x2="0" y2="-22" stroke="#09265D" strokeOpacity="0.5" strokeWidth="1" />
                        <path d="M 1.5 -21 V -3 L 13 -3 Z" fill="#E7A59A" />
                      </g>
                    </g>
                  </g>

                  {/* Stone bridge */}
                  <g style={par(3, 2)}>
                    <rect x="90" y="379" width="420" height="51" fill="#1B3F86" />
                    {[160, 300, 440].map((x) => (
                      <path key={x} d={`M ${x - 44} 430 V 420 A 44 28 0 0 1 ${x + 44} 420 V 430 Z`} fill="#B7CAEA" />
                    ))}
                    <rect x="84" y="370" width="432" height="9" rx="2" fill="#09265D" />
                    <line x1="90" y1="360" x2="510" y2="360" stroke="#09265D" strokeOpacity="0.85" strokeWidth="2.5" strokeLinecap="round" />
                    {Array.from({ length: 31 }, (_, i) => (
                      <rect key={i} x={96 + i * 14} y="360" width="2.5" height="10" fill="#09265D" fillOpacity="0.7" />
                    ))}

                    {/* Lamp posts */}
                    {[130, 470].map((x) => (
                      <g key={x}>
                        <rect x={x - 1.5} y="308" width="3" height="52" fill="#09265D" />
                        <circle className="lamp-ring" cx={x} cy="305" r="4" fill="#F0CD8E" />
                        <circle cx={x} cy="305" r="4.5" fill="#F6D5AE" />
                      </g>
                    ))}

                    {/* Bunting */}
                    <path className="string" pathLength="1" d="M 130 312 Q 300 366 470 312" stroke="#09265D" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" />
                    {FLAGS.map(([x, y], i) => (
                      <g key={i} transform={`translate(${x} ${y})`}>
                        <path className="flag" d="M -6 0 H 6 L 0 17 Z" fill={TONES[i % 4]} style={{ "--d": `${1.0 + i * 0.1}s` } as CSSVars} />
                      </g>
                    ))}
                  </g>

                  {/* Conversations lifting off the bridge */}
                  <g style={par(8, 6)}>
                    {BUBBLES.map((b, i) => (
                      <g key={i} transform={`translate(${b.x} 346)`}>
                        <g className="lift" style={{ "--l": `${b.delay}s` } as CSSVars}>
                          <path d="M -9 -10 H 9 A 4 4 0 0 1 13 -6 V 2 A 4 4 0 0 1 9 6 H -4 L -8 10 V 6 H -9 A 4 4 0 0 1 -13 2 V -6 A 4 4 0 0 1 -9 -10 Z" fill="#FFFFFF" stroke={b.tone} strokeWidth="1.5" />
                          {[-6, 0, 6].map((dx, k) => (
                            <circle key={dx} className="type" cx={dx} cy="-2" r="1.9" fill={b.tone} style={{ "--t": `${k * 0.22 + i * 0.3}s` } as CSSVars} />
                          ))}
                        </g>
                      </g>
                    ))}
                  </g>

                  {/* Birds */}
                  {motion &&
                    [
                      { d: "26s", b: "0s", y: 0, s: 1 },
                      { d: "30s", b: "-9s", y: 22, s: 0.8 },
                      { d: "34s", b: "-17s", y: -14, s: 0.65 },
                    ].map((bird, i) => (
                      <g key={i}>
                        <g transform={`translate(0 ${bird.y}) scale(${bird.s})`}>
                          <path className="wing" d="M -7 0 Q -3.5 -5 0 0 Q 3.5 -5 7 0" stroke="#09265D" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
                        </g>
                        <animateMotion dur={bird.d} begin={bird.b} repeatCount="indefinite" path="M 40 190 Q 200 150 320 200 T 580 170" />
                      </g>
                    ))}

                  {/* Banks and reeds */}
                  <path d="M 60 520 V 486 Q 120 470 180 520 Z" fill="#7D9BD3" />
                  <path d="M 540 520 V 490 Q 480 474 420 520 Z" fill="#7D9BD3" />
                  <g style={par(10, 4)}>
                    {[124, 476].map((x, gi) => (
                      <g key={x} transform={`translate(${x} 492)`}>
                        {([
                          ["M 0 0 Q -4 -30 -10 -56", 0],
                          ["M 6 0 Q 8 -36 4 -72", 0.6],
                          ["M 12 0 Q 16 -26 24 -48", 1.2],
                          ["M -6 0 Q -14 -22 -22 -40", 1.8],
                        ] as [string, number][]).map(([d, w], i) => (
                          <g key={i} className="reed" style={{ "--w": `${-(w + gi)}s` } as CSSVars}>
                            <path d={d} stroke="#3E5F9E" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round" />
                          </g>
                        ))}
                        <ellipse cx="4" cy="-78" rx="3" ry="8" fill="#3E5F9E" fillOpacity="0.8" />
                      </g>
                    ))}
                  </g>
                </g>

                {/* Window edge */}
                <path d="M 90 520 V 250 A 210 210 0 0 1 510 250 V 520" stroke="#09265D" strokeOpacity="0.14" strokeWidth="1.5" />
                <path d="M 90 520 V 250 A 210 210 0 0 1 510 250 V 520" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="3" transform="translate(0 0)" strokeLinecap="round" style={{ mixBlendMode: "soft-light" }} />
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
