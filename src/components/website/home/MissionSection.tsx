import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import RevealPart from "@/app/(website)/courses/RevealPart";

export default function MissionSection() {
  return (
    <section
      aria-labelledby="our-mission-heading"
      className="py-10 sm:py-14 bg-white"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-center">
          {/* Left: Pinned Founder Photo SVG */}
          <div className="md:col-span-5 flex justify-center">
            <RevealPart variant="scale-in" className="w-full max-w-[300px]">
              <svg
                viewBox="0 0 320 380"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Framed portrait illustration of the EducaBridge founder pinned to a wall"
                className="w-full h-auto block overflow-visible"
              >
                <defs>
                  <filter
                    id="pin-photo-shadow"
                    x="-15%"
                    y="-10%"
                    width="135%"
                    height="135%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="14"
                      stdDeviation="12"
                      floodColor="#09265D"
                      floodOpacity="0.14"
                    />
                  </filter>
                  <linearGradient
                    id="founder-backdrop"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#DCE8FF" />
                    <stop offset="100%" stopColor="#F3F7FF" />
                  </linearGradient>
                  <linearGradient
                    id="pushpin-head"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#09265D" />
                  </linearGradient>
                  <clipPath id="portrait-clip">
                    <rect x="44" y="62" width="232" height="236" rx="6" />
                  </clipPath>
                </defs>

                {/* Slight wall tilt */}
                <g transform="rotate(-2.5 160 190)">
                  {/* Polaroid / Photo Paper Frame */}
                  <rect
                    x="26"
                    y="44"
                    width="268"
                    height="312"
                    rx="10"
                    fill="#FFFFFF"
                    stroke="#E2E8F0"
                    strokeWidth="1.5"
                    filter="url(#pin-photo-shadow)"
                  />

                  {/* Photo Backdrop */}
                  <rect
                    x="44"
                    y="62"
                    width="232"
                    height="236"
                    rx="6"
                    fill="url(#founder-backdrop)"
                  />

                  {/* Founder Portrait Illustration */}
                  <g clipPath="url(#portrait-clip)">
                    {/* Subtle arched window accent */}
                    <circle cx="160" cy="148" r="88" fill="#FFFFFF" fillOpacity="0.55" />

                    {/* Hair (back) */}
                    <path
                      d="M110 158 C108 112 130 92 160 92 C190 92 212 112 210 158 L216 218 C216 226 196 232 160 232 C124 232 104 226 104 218 Z"
                      fill="#1E293B"
                    />

                    {/* Shoulders / Blazer */}
                    <path
                      d="M72 304 C82 252 116 232 160 232 C204 232 238 252 248 304 Z"
                      fill="#09265D"
                    />
                    {/* Blazer lapels */}
                    <path
                      d="M160 236 L136 284 L118 242 C130 235 145 232 160 232 Z"
                      fill="#143A82"
                    />
                    <path
                      d="M160 236 L184 284 L202 242 C190 235 175 232 160 232 Z"
                      fill="#143A82"
                    />
                    {/* Inner blouse */}
                    <path
                      d="M138 232 L160 288 L182 232 Z"
                      fill="#FFFFFF"
                    />

                    {/* Neck */}
                    <rect
                      x="146"
                      y="196"
                      width="28"
                      height="40"
                      rx="10"
                      fill="#E8B89A"
                    />

                    {/* Face */}
                    <ellipse cx="160" cy="160" rx="38" ry="44" fill="#F2C8AD" />

                    {/* Hair (front sweep) */}
                    <path
                      d="M120 154 C122 122 142 106 164 108 C186 110 202 126 202 154 C194 134 176 124 156 124 C140 124 128 134 120 154 Z"
                      fill="#1E293B"
                    />

                    {/* Eyebrows */}
                    <path
                      d="M138 148 Q145 144 152 147"
                      stroke="#1E293B"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M168 147 Q175 144 182 148"
                      stroke="#1E293B"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    {/* Eyes */}
                    <circle cx="145" cy="157" r="2.8" fill="#1E293B" />
                    <circle cx="175" cy="157" r="2.8" fill="#1E293B" />

                    {/* Subtle cheeks */}
                    <ellipse cx="137" cy="170" rx="6" ry="3.5" fill="#E7A59A" fillOpacity="0.45" />
                    <ellipse cx="183" cy="170" rx="6" ry="3.5" fill="#E7A59A" fillOpacity="0.45" />

                    {/* Warm smile */}
                    <path
                      d="M148 176 Q160 185 172 176"
                      stroke="#9F5F4C"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />

                    {/* Small gold earrings */}
                    <circle cx="121" cy="170" r="3" fill="#F0CD8E" />
                    <circle cx="199" cy="170" r="3" fill="#F0CD8E" />
                  </g>

                  {/* Photo Caption */}
                  <text
                    x="160"
                    y="328"
                    textAnchor="middle"
                    fill="#09265D"
                    fontSize="14"
                    fontWeight="700"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    Founder, EducaBridge
                  </text>
                </g>

                {/* Wall Push Pin / Tack at the Top Center */}
                <g>
                  {/* Pin shadow on the photo frame */}
                  <ellipse
                    cx="166"
                    cy="50"
                    rx="11"
                    ry="5"
                    fill="#09265D"
                    fillOpacity="0.2"
                  />
                  {/* Metallic needle */}
                  <line
                    x1="160"
                    y1="38"
                    x2="160"
                    y2="52"
                    stroke="#64748B"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Pin base */}
                  <circle cx="160" cy="34" r="13" fill="url(#pushpin-head)" />
                  {/* Highlight on pin head */}
                  <circle cx="155" cy="29" r="3.5" fill="#FFFFFF" fillOpacity="0.45" />
                </g>
              </svg>
            </RevealPart>
          </div>

          {/* Right: Heading & Founder's Mission Quote */}
          <div className="md:col-span-7 space-y-6 text-center md:text-left">
            <RevealPart variant="fade-up" className="space-y-5">
              <h2
                id="our-mission-heading"
                className="font-black text-[#09265D] tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+2vw,2.5rem)]"
              >
                Our Mission
              </h2>

              <blockquote className="relative text-lg sm:text-xl text-slate-700 leading-relaxed font-medium">
                <span
                  aria-hidden="true"
                  className="text-4xl font-serif text-[#2458CC]/30 leading-none mr-1 align-top"
                >
                  &ldquo;
                </span>
                EducaBridge was built on a simple belief: learning a new
                language should feel human, supportive, and within reach for
                everyone. Through small live cohorts and teachers who truly
                listen, we bridge learners to new cultures, careers, and
                opportunities around the world.
                <span
                  aria-hidden="true"
                  className="text-4xl font-serif text-[#2458CC]/30 leading-none ml-1 align-bottom"
                >
                  &rdquo;
                </span>
              </blockquote>

              <p className="text-sm font-bold text-[#09265D]">
                — Founder, EducaBridge Academy
              </p>
            </RevealPart>

            <RevealPart variant="fade-up" delay={80}>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#2458CC] hover:text-[#09265D] transition-colors"
              >
                <span>Learn More About Us</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </RevealPart>
          </div>
        </div>
      </div>
    </section>
  );
}
