"use client";

import React, { useEffect, useRef, useState } from "react";
import { GraduationCap, Layers, Star, UserCheck } from "lucide-react";

interface StatItem {
  icon: React.ElementType;
  label: string;
  staticValue?: string;
  target?: number;
  decimals?: number;
  suffix?: string;
}

const stats: StatItem[] = [
  {
    icon: UserCheck,
    staticValue: "1:1",
    label: "Personalized Attention",
  },
  {
    icon: Layers,
    staticValue: "A1–C2",
    label: "Language Learning Levels",
  },
  {
    icon: Star,
    target: 4.8,
    decimals: 1,
    suffix: "/5",
    label: "Learner Rating",
  },
  {
    icon: GraduationCap,
    target: 100,
    suffix: "+",
    label: "Students Taught",
  },
];

function AnimatedCounter({
  target,
  decimals = 0,
  suffix = "",
  start,
  duration = 1600,
}: {
  target: number;
  decimals?: number;
  suffix?: string;
  start: boolean;
  duration?: number;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!start) return;

    let animationFrameId: number;
    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      setCount(eased * target);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setCount(target);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrameId);
  }, [start, target, duration]);

  const displayValue =
    decimals > 0 ? count.toFixed(decimals) : Math.round(count).toString();

  return (
    <span className="tabular-nums">
      {displayValue}
      {suffix}
    </span>
  );
}

export default function StatsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="stats-heading"
      className="relative py-10 sm:py-14 text-white overflow-x-clip"
    >
      {/* Subtle rising bubbles in shallow water */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        {[
          { left: "10%", bottom: "12%", size: 8, dur: "10s", delay: "-1s" },
          { left: "42%", bottom: "8%", size: 6, dur: "9s", delay: "-4s" },
          { left: "78%", bottom: "10%", size: 10, dur: "11s", delay: "-2s" },
        ].map((b, i) => (
          <span
            key={i}
            className="eb-bubble absolute rounded-full border border-white/35 bg-white/10"
            style={{
              left: b.left,
              bottom: b.bottom,
              width: b.size,
              height: b.size,
              ["--dur" as string]: b.dur,
              ["--delay" as string]: b.delay,
            }}
          />
        ))}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Consistent Centered Section Header */}
        <div className="max-w-2xl mx-auto text-center space-y-2 mb-7 sm:mb-8">
          <h2
            id="stats-heading"
            className="font-black text-white tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+2vw,2.5rem)]"
          >
            Our Impact in Numbers
          </h2>
          <p className="text-sm sm:text-base text-sky-100/85 leading-relaxed">
            Trusted by learners building fluency across languages and global exams.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="group relative flex flex-col items-center text-center p-6 sm:p-7 rounded-2xl bg-white/[0.08] hover:bg-white/[0.13] backdrop-blur-md border border-white/15 hover:border-white/30 shadow-lg shadow-blue-950/15 transition-all duration-300"
              >
                <div className="w-11 h-11 rounded-xl bg-white/95 text-[#1953d1] flex items-center justify-center mb-4 shadow-sm group-hover:scale-105 transition-transform duration-300">
                  <Icon className="w-5 h-5" />
                </div>

                <span className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-none">
                  {stat.staticValue ? (
                    stat.staticValue
                  ) : (
                    <AnimatedCounter
                      target={stat.target!}
                      decimals={stat.decimals}
                      suffix={stat.suffix}
                      start={inView}
                    />
                  )}
                </span>

                <span className="text-xs sm:text-sm font-semibold text-sky-100/90 mt-2.5 tracking-wide">
                  {stat.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
