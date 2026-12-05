"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  GraduationCap,
  BookOpenCheck,
  HeartHandshake,
} from "lucide-react";

/* Short and scannable: three ideas, a few words each. */
const pillars = [
  { icon: GraduationCap, title: "Quality education for all" },
  { icon: BookOpenCheck, title: "Clarity with practice" },
  { icon: HeartHandshake, title: "Support at every step" },
];

/* Same muted tones as the hero illustration. */
const TONES = ["#E7A59A", "#F0CD8E", "#8FC9B6", "#8EA9E6"];

const CLOUDS = [
  { x: 205, y: 116, s: 0.9, a: 24, d: 0 },
  { x: 160, y: 226, s: 0.6, a: 18, d: -8 },
];

const cssVars = (v: Record<string, string>) => v as React.CSSProperties;

const par = (x: number, y: number): React.CSSProperties => ({
  transform: `translate(calc(var(--px, 0) * ${x}px), calc(var(--py, 0) * ${y}px))`,
  transition: "transform 400ms ease-out",
});

interface RevealPartProps {
  children: React.ReactNode;
  variant?: "fade-up" | "scale-in";
  delay?: number;
  className?: string;
}

/** Plays its entrance once, when it first scrolls into view. */
function RevealPart({
  children,
  variant = "fade-up",
  delay = 0,
  className = "",
}: RevealPartProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -50px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hidden =
    variant === "fade-up" ? "opacity-0 translate-y-7" : "opacity-0 scale-95";
  const shown =
    variant === "fade-up" ? "opacity-100 translate-y-0" : "opacity-100 scale-100";

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isVisible ? shown : hidden
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function MissionSection() {
  const bridgeRef = useRef<HTMLDivElement | null>(null);
  const artRef = useRef<HTMLDivElement | null>(null);
  const [bridgeVisible, setBridgeVisible] = useState(false);
  const [motion, setMotion] = useState(true);

  useEffect(() => {
    const node = bridgeRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setBridgeVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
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
    <section className="relative py-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20 bg-gradient-to-b from-white via-[#F9FBFF] to-[#F2F6FF] overflow-hidden">
      <style jsx>{`
        @keyframes msPop {
          from { opacity: 0; transform: scale(0.3); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes msSway {
          0%, 100% { transform: rotate(-8deg); }
          50% { transform: rotate(8deg); }
        }
        @keyframes msReed {
          0%, 100% { transform: rotate(-3deg); }
          50% { transform: rotate(3deg); }
        }
        @keyframes msLift {
          0% { opacity: 0; transform: translateY(0) scale(0.6); }
          15% { opacity: 1; transform: translateY(-12px) scale(1); }
          80% { opacity: 1; }
          100% { opacity: 0; transform: translateY(-110px) scale(1); }
        }
        @keyframes msType {
          0%, 70%, 100% { opacity: 0.3; }
          35% { opacity: 1; }
        }
        @keyframes msDash {
          to { stroke-dashoffset: -48; }
        }
        @keyframes msBreathe {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.08); opacity: 1; }
        }
        @keyframes msDrift {
          from { transform: translateX(calc(var(--a, 30px) * -1)); }
          to { transform: translateX(var(--a, 30px)); }
        }
        @keyframes msFloat {
          0%, 100% { transform: translateY(0) rotate(-1deg); }
          50% { transform: translateY(-9px) rotate(1.5deg); }
        }
        @keyframes msSpin {
          to { transform: rotate(360deg); }
        }
        @keyframes msTwinkle {
          0%, 100% { opacity: 0.3; transform: scale(0.7); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes msFlap {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.4); }
        }
        @keyframes msShadow {
          0%, 100% { transform: scaleX(1); opacity: 0.9; }
          50% { transform: scaleX(0.92); opacity: 0.65; }
        }

        .sun-glow {
          transform-box: fill-box;
          transform-origin: center;
          animation: msBreathe 8s ease-in-out infinite;
        }
        .rays {
          transform-box: fill-box;
          transform-origin: center;
          animation: msSpin 80s linear infinite;
        }
        .drift {
          animation: msDrift var(--dur, 16s) ease-in-out var(--d, 0s) infinite alternate;
        }
        .cap {
          transform-box: fill-box;
          transform-origin: center;
          animation: msFloat 5.5s ease-in-out infinite;
        }
        .tassel {
          transform-box: fill-box;
          transform-origin: 50% 0;
          animation: msSway 3s ease-in-out infinite;
        }
        .shadow {
          transform-box: fill-box;
          transform-origin: center;
          animation: msShadow 5.5s ease-in-out infinite;
        }
        .plant {
          transform-box: fill-box;
          transform-origin: 50% 100%;
          animation: msReed 5s ease-in-out infinite;
        }
        .leaf {
          transform-box: fill-box;
          transform-origin: 0% 100%;
          animation: msPop 0.6s cubic-bezier(0.2, 1.3, 0.4, 1) var(--d) both;
        }
        .lift {
          animation: msLift 8.8s ease-out var(--l) infinite both;
        }
        .type {
          animation: msType 1.6s ease-in-out var(--t) infinite;
        }
        .trail {
          stroke-dasharray: 3 9;
          animation: msDash 6s linear infinite;
        }
        .spark {
          transform-box: fill-box;
          transform-origin: center;
          animation: msTwinkle 3.4s ease-in-out var(--s) infinite;
        }
        .reed {
          transform-box: fill-box;
          transform-origin: 50% 100%;
          animation: msReed 4.5s ease-in-out var(--w) infinite;
        }
        .wing {
          transform-box: fill-box;
          transform-origin: 50% 100%;
          animation: msFlap 0.7s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .art :global(*) {
            animation: none !important;
          }
        }
      `}</style>

      {/* Background bridge SVG (unchanged) */}
      <div
        className="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          ref={bridgeRef}
          className={`absolute inset-x-0 -bottom-[2px] flex justify-center overflow-hidden transition-all duration-1000 ease-out ${
            bridgeVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-8"
          }`}
        >
          <img
            src="/images/home-mission-bridge.svg"
            alt=""
            className="block w-full min-w-[768px] max-w-none h-auto"
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: illustrated arch window */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <RevealPart variant="scale-in" className="w-full max-w-[400px] sm:max-w-[440px]">
              <div
                ref={artRef}
                onPointerMove={onMove}
                onPointerLeave={onLeave}
                className="art select-none"
              >
                <svg
                  viewBox="0 0 600 560"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="Illustration of three stacked books topped with a floating graduation cap, a young plant beside them, a paper plane crossing the sky and speech bubbles rising, all seen through an arched window."
                  className="w-full h-auto overflow-visible"
                >
                  <defs>
                    <clipPath id="ms-arch">
                      <path d="M 90 520 V 250 A 210 210 0 0 1 510 250 V 520 Z" />
                    </clipPath>
                    <linearGradient id="ms-sky" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="470">
                      <stop offset="0" stopColor="#D3E2F6" />
                      <stop offset="0.6" stopColor="#E9F0FA" />
                      <stop offset="1" stopColor="#F8EEE3" />
                    </linearGradient>
                    <radialGradient id="ms-sun" cx="50%" cy="50%" r="50%">
                      <stop offset="0" stopColor="#FCE6C6" />
                      <stop offset="1" stopColor="#F2C99B" />
                    </radialGradient>
                    <filter id="ms-soft" x="-20%" y="-20%" width="140%" height="140%">
                      <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#09265D" floodOpacity="0.12" />
                    </filter>
                  </defs>

                  {/* Ground shadow, dashed outer arch and a dot travelling it */}
                  <ellipse cx="300" cy="528" rx="236" ry="10" fill="#09265D" fillOpacity="0.07" />
                  <path d="M 74 520 V 250 A 226 226 0 0 1 526 250 V 520" stroke="#2458CC" strokeOpacity="0.28" strokeWidth="1.25" strokeDasharray="2 8" strokeLinecap="round" />
                  {motion && (
                    <g>
                      <circle r="6" fill="#E7A59A" fillOpacity="0.3" />
                      <circle r="2.6" fill="#E7A59A" />
                      <animateMotion dur="16s" repeatCount="indefinite" path="M 74 520 V 250 A 226 226 0 0 1 526 250 V 520" />
                    </g>
                  )}

                  <g filter="url(#ms-soft)">
                    <path d="M 90 520 V 250 A 210 210 0 0 1 510 250 V 520 Z" fill="#E9F0FA" />
                  </g>

                  <g clipPath="url(#ms-arch)">
                    <rect x="60" y="30" width="480" height="470" fill="url(#ms-sky)" />

                    {/* Sun with slow rays */}
                    <g style={par(-3, -2)}>
                      <circle className="sun-glow" cx="390" cy="170" r="70" fill="#F6D5AE" fillOpacity="0.35" />
                      <g className="rays">
                        {Array.from({ length: 12 }, (_, i) => {
                          const a = (i * 30 * Math.PI) / 180;
                          return (
                            <line
                              key={i}
                              x1={390 + Math.cos(a) * 52}
                              y1={170 + Math.sin(a) * 52}
                              x2={390 + Math.cos(a) * (i % 2 ? 60 : 66)}
                              y2={170 + Math.sin(a) * (i % 2 ? 60 : 66)}
                              stroke="#F0CD8E"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                            />
                          );
                        })}
                      </g>
                      <circle cx="390" cy="170" r="40" fill="url(#ms-sun)" />
                    </g>

                    {/* Clouds */}
                    <g style={par(-6, -3)}>
                      {CLOUDS.map((c, i) => (
                        <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.s})`}>
                          <g className="drift" style={cssVars({ "--a": `${c.a}px`, "--d": `${c.d}s`, "--dur": `${15 + i * 3}s` })}>
                            <rect x="-40" y="-8" width="80" height="16" rx="8" fill="#FFFFFF" fillOpacity="0.9" />
                            <circle cx="-12" cy="-10" r="12" fill="#FFFFFF" fillOpacity="0.9" />
                            <circle cx="10" cy="-14" r="15" fill="#FFFFFF" fillOpacity="0.9" />
                          </g>
                        </g>
                      ))}
                    </g>

                    {/* Paper plane and its dotted trail */}
                    <path className="trail" d="M 70 330 Q 200 250 300 290 T 560 215" stroke="#2458CC" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" />
                    {motion && (
                      <g>
                        <path d="M -10 0 L 12 -5 L 3 6 Z" fill="#FFFFFF" stroke="#09265D" strokeOpacity="0.55" strokeWidth="1" strokeLinejoin="round" />
                        <path d="M -10 0 L 3 6 L 0 1 Z" fill="#C5D5EF" />
                        <animateMotion dur="13s" repeatCount="indefinite" rotate="auto" path="M 70 330 Q 200 250 300 290 T 560 215" />
                      </g>
                    )}

                    {/* Hills and ground */}
                    <g style={par(-5, -2)}>
                      <path d="M 40 380 Q 140 330 230 366 T 380 356 T 560 372 V 520 H 40 Z" fill="#C5D5EF" />
                    </g>
                    <g style={par(-2, -1)}>
                      <path d="M 40 422 Q 160 384 260 414 T 420 404 T 560 418 V 520 H 40 Z" fill="#A8BEE6" />
                    </g>
                    <path d="M 40 482 Q 300 450 560 482 V 520 H 40 Z" fill="#7D9BD3" />
                    {[[118, 492, 0], [150, 500, 1], [466, 494, 2], [498, 487, 3]].map(([x, y, t]) => (
                      <circle key={x} cx={x} cy={y} r="3" fill={TONES[t]} />
                    ))}

                    {/* Birds */}
                    {motion &&
                      [
                        { d: "28s", b: "0s", y: 0, s: 1 },
                        { d: "34s", b: "-14s", y: 24, s: 0.7 },
                      ].map((bird, i) => (
                        <g key={i}>
                          <g transform={`translate(0 ${bird.y}) scale(${bird.s})`}>
                            <path className="wing" d="M -7 0 Q -3.5 -5 0 0 Q 3.5 -5 7 0" stroke="#09265D" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
                          </g>
                          <animateMotion dur={bird.d} begin={bird.b} repeatCount="indefinite" path="M 40 150 Q 200 110 320 160 T 580 130" />
                        </g>
                      ))}

                    {/* Sapling */}
                    <g style={par(6, 3)}>
                      <g transform="translate(168 470)">
                        <g className="plant">
                          <path d="M 0 0 Q -4 -28 2 -50" stroke="#3E5F9E" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
                          <path className="leaf" style={cssVars({ "--d": "0.8s" })} d="M 2 -44 Q -22 -50 -24 -68 Q -4 -66 2 -44 Z" fill="#8FC9B6" />
                          <path className="leaf" style={cssVars({ "--d": "1.1s" })} d="M 1 -34 Q 24 -40 28 -58 Q 8 -58 1 -34 Z" fill="#8EA9E6" />
                        </g>
                      </g>
                    </g>

                    {/* Book stack */}
                    <g style={par(4, 2)}>
                      <ellipse className="shadow" cx="300" cy="471" rx="112" ry="7" fill="#09265D" fillOpacity="0.16" />

                      <rect x="210" y="432" width="180" height="36" rx="5" fill="#8EA9E6" />
                      <rect x="372" y="437" width="14" height="26" rx="2" fill="#F6F1E6" />
                      {[444, 450, 456].map((y) => (
                        <line key={y} x1="374" y1={y} x2="384" y2={y} stroke="#D9CFBD" strokeWidth="1" />
                      ))}
                      <rect x="222" y="432" width="4" height="36" fill="#FFFFFF" fillOpacity="0.45" />
                      <rect x="232" y="432" width="4" height="36" fill="#FFFFFF" fillOpacity="0.45" />

                      <rect x="236" y="398" width="150" height="34" rx="5" fill="#E7A59A" />
                      <rect x="368" y="403" width="14" height="24" rx="2" fill="#F6F1E6" />
                      {[410, 416, 422].map((y) => (
                        <line key={y} x1="370" y1={y} x2="380" y2={y} stroke="#D9CFBD" strokeWidth="1" />
                      ))}
                      <rect x="248" y="398" width="4" height="34" fill="#FFFFFF" fillOpacity="0.45" />
                      <rect x="258" y="398" width="4" height="34" fill="#FFFFFF" fillOpacity="0.45" />

                      <rect x="224" y="366" width="128" height="32" rx="5" fill="#8FC9B6" />
                      <rect x="336" y="371" width="12" height="22" rx="2" fill="#F6F1E6" />
                      {[377, 383, 389].map((y) => (
                        <line key={y} x1="338" y1={y} x2="346" y2={y} stroke="#D9CFBD" strokeWidth="1" />
                      ))}
                      <rect x="236" y="366" width="4" height="32" fill="#FFFFFF" fillOpacity="0.45" />
                      <rect x="246" y="366" width="4" height="32" fill="#FFFFFF" fillOpacity="0.45" />

                      {/* Floating graduation cap */}
                      <g className="cap">
                        <g transform="translate(0 -6)">
                          <path d="M 258 350 V 364 Q 288 376 318 364 V 350 Q 288 362 258 350 Z" fill="#14316E" />
                          <polygon points="288,324 350,342 288,360 226,342" fill="#1B3F86" />
                          <polygon points="288,324 350,342 288,342" fill="#2458CC" fillOpacity="0.55" />
                          <path d="M 288 342 L 340 345" stroke="#F0CD8E" strokeWidth="2" strokeLinecap="round" />
                          <g transform="translate(340 345)">
                            <g className="tassel">
                              <line x1="0" y1="0" x2="0" y2="24" stroke="#F0CD8E" strokeWidth="2" strokeLinecap="round" />
                              <rect x="-4" y="22" width="8" height="11" rx="2" fill="#F0CD8E" />
                            </g>
                          </g>
                          <circle cx="288" cy="342" r="3.2" fill="#F0CD8E" />
                        </g>
                      </g>
                    </g>

                    {/* Sparkles */}
                    {[[196, 306, 0], [404, 292, 1.1], [326, 262, 2.2]].map(([x, y, s]) => (
                      <g key={x} transform={`translate(${x} ${y})`}>
                        <path className="spark" d="M 0 -7 Q 0 0 7 0 Q 0 0 0 7 Q 0 0 -7 0 Q 0 0 0 -7 Z" fill="#F0CD8E" style={cssVars({ "--s": `${s}s` })} />
                      </g>
                    ))}

                    {/* Conversations rising from the books */}
                    <g style={par(8, 6)}>
                      {[
                        { x: 186, tone: TONES[3], l: 0 },
                        { x: 414, tone: TONES[0], l: 4.4 },
                      ].map((b, i) => (
                        <g key={i} transform={`translate(${b.x} 410)`}>
                          <g className="lift" style={cssVars({ "--l": `${b.l}s` })}>
                            <path d="M -9 -10 H 9 A 4 4 0 0 1 13 -6 V 2 A 4 4 0 0 1 9 6 H -4 L -8 10 V 6 H -9 A 4 4 0 0 1 -13 2 V -6 A 4 4 0 0 1 -9 -10 Z" fill="#FFFFFF" stroke={b.tone} strokeWidth="1.5" />
                            {[-6, 0, 6].map((dx, k) => (
                              <circle key={dx} className="type" cx={dx} cy="-2" r="1.9" fill={b.tone} style={cssVars({ "--t": `${k * 0.22 + i * 0.3}s` })} />
                            ))}
                          </g>
                        </g>
                      ))}
                    </g>

                    {/* Reeds on the right */}
                    <g style={par(10, 4)}>
                      <g transform="translate(446 478)">
                        {[
                          ["M 0 0 Q -4 -30 -10 -56", 0],
                          ["M 6 0 Q 8 -36 4 -72", 0.6],
                          ["M 12 0 Q 16 -26 24 -48", 1.2],
                        ].map(([d, w], i) => (
                          <g key={i} className="reed" style={cssVars({ "--w": `${-(Number(w) + 1)}s` })}>
                            <path d={String(d)} stroke="#3E5F9E" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round" />
                          </g>
                        ))}
                        <ellipse cx="4" cy="-78" rx="3" ry="8" fill="#3E5F9E" fillOpacity="0.8" />
                      </g>
                    </g>
                  </g>

                  {/* Window edge */}
                  <path d="M 90 520 V 250 A 210 210 0 0 1 510 250 V 520" stroke="#09265D" strokeOpacity="0.14" strokeWidth="1.5" />
                </svg>
              </div>
            </RevealPart>
          </div>

          {/* Right: minimal copy */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <RevealPart variant="fade-up" className="space-y-5">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-blue-100 shadow-sm text-xs sm:text-sm font-semibold text-[#09265D]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2458CC] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2458CC]" />
                </span>
                <span>Our Mission</span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-[#09265D] tracking-[-0.025em] leading-[1.12]">
                Empowering Learners,{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2458CC] to-[#3B82F6]">
                  Building Futures
                </span>
              </h2>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                We make quality learning accessible, engaging and effective for
                every learner.
              </p>

              <ul className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                {pillars.map((p) => {
                  const Icon = p.icon;
                  return (
                    <li
                      key={p.title}
                      className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-blue-100 px-3.5 py-2 text-sm font-semibold text-[#09265D] shadow-sm"
                    >
                      <Icon className="w-4 h-4 text-[#2458CC]" />
                      {p.title}
                    </li>
                  );
                })}
              </ul>
            </RevealPart>

            <RevealPart
              variant="fade-up"
              delay={100}
              className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5"
            >
              <Link
                href="/about"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#2458CC] hover:bg-[#1b45a6] text-white text-sm sm:text-base font-semibold shadow-md shadow-blue-600/20 hover:shadow-lg hover:shadow-blue-600/25 hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.98]"
              >
                <span>Learn More About Us</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>

              <Link
                href="/courses"
                className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white hover:bg-slate-50 text-[#09265D] border border-slate-200 hover:border-blue-200 text-sm sm:text-base font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                Explore Courses
              </Link>
            </RevealPart>
          </div>
        </div>
      </div>
    </section>
  );
}