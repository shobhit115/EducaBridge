import React from "react";
import { Star } from "lucide-react";
import RevealPart from "@/app/(website)/courses/RevealPart";

const TESTIMONIALS = [
  {
    name: "Aarav Sharma",
    role: "French A1 Cohort",
    initials: "AS",
    accent: "bg-[#8EA9E6]/25 text-[#DBEAFE] border-[#8EA9E6]/40",
    quote:
      "The small batch size made speaking French feel natural from week one. I could ask questions freely and always got clear feedback.",
  },
  {
    name: "Priya Nair",
    role: "German A1–A2 Intensive",
    initials: "PN",
    accent: "bg-[#8FC9B6]/25 text-[#D1FAE5] border-[#8FC9B6]/40",
    quote:
      "Everything is structured clearly on my dashboard — class timings, links, and reminders. It helped me stay consistent and pass Goethe A1.",
  },
  {
    name: "Rohan Mehta",
    role: "IELTS Academic Mastery",
    initials: "RM",
    accent: "bg-[#F0CD8E]/25 text-[#FEF3C7] border-[#F0CD8E]/40",
    quote:
      "Live speaking practice with our instructor boosted my confidence enormously. I improved my writing structure and achieved my target band.",
  },
];

export default function TestimonialsSection() {
  return (
    <section
      aria-labelledby="testimonials-heading"
      className="relative py-10 sm:py-14 overflow-x-clip"
    >
      {/* Decorative Sea Creatures SVGs */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        {/* Graceful Sea Turtle gliding left (bottom-left) */}
        <svg
          viewBox="0 0 180 110"
          className="eb-swim-left absolute bottom-6 left-[6%] w-28 sm:w-36 opacity-35"
          style={{ ["--dur" as string]: "26s", ["--delay" as string]: "-6s" }}
        >
          {/* Back flippers */}
          <ellipse cx="118" cy="70" rx="14" ry="7" transform="rotate(28 118 70)" fill="#8FC9B6" />
          {/* Front flipper */}
          <path d="M72 64 Q44 82 58 98 Q80 86 90 66 Z" fill="#8FC9B6" />
          {/* Head */}
          <ellipse cx="38" cy="50" rx="14" ry="9" transform="rotate(-10 38 50)" fill="#8FC9B6" />
          <circle cx="32" cy="48" r="1.8" fill="#09265D" />
          {/* Shell */}
          <path d="M52 58 Q88 18 134 54 Q108 72 52 58 Z" fill="#63A896" />
          <path
            d="M72 52 Q92 34 114 49"
            stroke="#B6E3D4"
            strokeOpacity="0.6"
            strokeWidth="2"
            fill="none"
          />
          {/* Top fin */}
          <path d="M84 42 Q100 18 110 24 Q102 38 96 44 Z" fill="#8FC9B6" fillOpacity="0.7" />
        </svg>

        {/* Delicate Translucent Jellyfish (right side) */}
        <svg
          viewBox="0 0 110 170"
          className="eb-jelly absolute top-14 right-4 sm:right-12 w-20 sm:w-24 opacity-45"
          style={{ ["--dur" as string]: "6.8s", ["--delay" as string]: "-1s" }}
        >
          {/* Bell */}
          <path
            d="M18 68 C18 28 92 28 92 68 C82 78 68 70 55 78 C42 70 28 78 18 68 Z"
            fill="#93C5FD"
            fillOpacity="0.5"
            stroke="#DBEAFE"
            strokeOpacity="0.7"
            strokeWidth="1.5"
          />
          <ellipse cx="55" cy="50" rx="22" ry="12" fill="#E0F2FE" fillOpacity="0.3" />
          {/* Tentacles */}
          <g stroke="#BFDBFE" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M32 76 Q24 108 34 140 Q38 152 30 164" />
            <path d="M46 78 Q54 112 44 144 Q40 156 48 166" />
            <path d="M64 78 Q56 112 66 144 Q70 156 62 166" />
            <path d="M78 76 Q86 108 76 140 Q72 152 80 164" />
          </g>
        </svg>

        {/* Rising Bubbles */}
        {[
          { left: "8%", bottom: "10%", size: 10, dur: "10s", delay: "0s" },
          { left: "22%", bottom: "4%", size: 6, dur: "8s", delay: "-3s" },
          { left: "76%", bottom: "14%", size: 8, dur: "9.5s", delay: "-5s" },
          { left: "89%", bottom: "6%", size: 12, dur: "12s", delay: "-2s" },
          { left: "54%", bottom: "2%", size: 7, dur: "11s", delay: "-7s" },
        ].map((b, i) => (
          <span
            key={i}
            className="eb-bubble absolute rounded-full border border-white/40 bg-white/10"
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

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Consistent Centered Section Header (no badge) */}
        <div className="max-w-2xl mx-auto text-center space-y-2 mb-7 sm:mb-8">
          <RevealPart variant="fade-up">
            <h2
              id="testimonials-heading"
              className="font-black text-white tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+2vw,2.5rem)]"
            >
              What Our Learners Say
            </h2>
          </RevealPart>
          <RevealPart variant="fade-up" delay={70}>
            <p className="text-sm sm:text-base text-sky-100/85 leading-relaxed">
              Hear from students building real language confidence in our live cohorts.
            </p>
          </RevealPart>
        </div>

        {/* 3 Clean Glassmorphic Underwater Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((item, idx) => (
            <RevealPart
              key={item.name}
              variant="fade-up"
              delay={idx * 80}
              className="h-full"
            >
              <article className="h-full rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] backdrop-blur-md border border-white/15 p-6 flex flex-col justify-between gap-6 transition-colors">
                <div className="space-y-4">
                  {/* Rating Stars */}
                  <div
                    className="flex items-center gap-1 text-[#F0CD8E]"
                    aria-label="5 out of 5 stars"
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>

                  {/* Quote */}
                  <blockquote className="text-sm sm:text-base text-white/95 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>

                {/* Attribution */}
                <footer className="flex items-center gap-3 pt-4 border-t border-white/10">
                  <span
                    aria-hidden="true"
                    className={`w-10 h-10 rounded-full border flex items-center justify-center text-xs font-extrabold shrink-0 ${item.accent}`}
                  >
                    {item.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-sky-200/80 truncate">
                      {item.role}
                    </p>
                  </div>
                </footer>
              </article>
            </RevealPart>
          ))}
        </div>
      </div>
    </section>
  );
}
