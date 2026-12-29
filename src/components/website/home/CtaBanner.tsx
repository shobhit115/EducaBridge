"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

type RevealVariant = "fade-up" | "slide-right" | "pop-in" | "scale-in";

interface RevealPartProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  className?: string;
}

function RevealPart({
  children,
  variant = "fade-up",
  delay = 0,
  className = "",
}: RevealPartProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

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
      {
        threshold: 0.2,
        rootMargin: "0px 0px -45px 0px",
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => setHasEntered(true), 750 + delay);
    return () => clearTimeout(timer);
  }, [isVisible, delay]);

  const hiddenStyles: Record<RevealVariant, string> = {
    "fade-up": "opacity-0 translate-y-6",
    "slide-right": "opacity-0 translate-x-6 translate-y-3",
    "pop-in": "opacity-0 translate-y-6 scale-90",
    "scale-in": "opacity-0 scale-95",
  };

  const visibleStyles: Record<RevealVariant, string> = {
    "fade-up": "opacity-100 translate-y-0",
    "slide-right": "opacity-100 translate-x-0 translate-y-0",
    "pop-in": "opacity-100 translate-y-0 scale-100",
    "scale-in": "opacity-100 scale-100",
  };

  return (
    <div
      ref={ref}
      style={{ transitionDelay: hasEntered ? "0ms" : `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isVisible ? visibleStyles[variant] : hiddenStyles[variant]
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function CtaBanner() {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardVisible, setCardVisible] = useState(false);

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCardVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.15,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Deep-Ocean Glass Banner */}
        <div
          ref={cardRef}
          className={`relative rounded-2xl bg-white/[0.07] border border-white/15 backdrop-blur-md text-white p-8 sm:p-12 shadow-2xl shadow-black/25 overflow-clip transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            cardVisible
              ? "opacity-100 translate-y-0 scale-100"
              : "opacity-0 translate-y-8 scale-[0.98]"
          }`}
        >
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-2.5 max-w-xl text-center md:text-left">
              <RevealPart variant="fade-up">
                <h2 className="font-black tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+1.8vw,2.35rem)]">
                  Let&apos;s Build Your Learning Bridge Together
                </h2>
              </RevealPart>

              <RevealPart variant="fade-up" delay={80}>
                <p className="text-sm sm:text-base text-sky-100/85 leading-relaxed">
                  Join EducaBridge Academy today and take the next step towards
                  your academic and career goals.
                </p>
              </RevealPart>
            </div>

            <RevealPart variant="pop-in" className="shrink-0 flex justify-center">
              <Link
                href="/signin"
                className="group relative overflow-hidden inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-white hover:bg-sky-50 text-[#09265D] font-bold text-sm sm:text-base shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.98]"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 text-[#2458CC] transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </RevealPart>
          </div>
        </div>
      </div>
    </section>
  );
}