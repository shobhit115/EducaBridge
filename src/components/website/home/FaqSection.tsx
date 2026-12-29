"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import RevealPart from "@/app/(website)/courses/RevealPart";

type FaqCategory =
  | "Enrollment"
  | "Classes"
  | "Courses & Exams"
  | "Payments & Access";

interface FaqItem {
  category: FaqCategory;
  q: string;
  a: string;
}

const FAQ_CATEGORIES: FaqCategory[] = [
  "Enrollment",
  "Classes",
  "Courses & Exams",
  "Payments & Access",
];

const FAQS: FaqItem[] = [
  {
    category: "Enrollment",
    q: "How do I enroll in a course on EducaBridge?",
    a: "Browse our available courses on the Courses page, open any course to view its syllabus and open batches, then sign in as a student to complete your enrollment and payment securely.",
  },
  {
    category: "Enrollment",
    q: "Can I view course details before creating an account?",
    a: "Yes. Anyone can browse available and coming-soon courses, explore full syllabi, and check batch timings without signing in. You only need an account when you are ready to buy and enroll.",
  },
  {
    category: "Enrollment",
    q: "Can I book a free demo class before enrolling?",
    a: "Yes. Reach out through our Contact page or your student portal to request a complimentary demo session so our team can assess your level and recommend the best cohort.",
  },
  {
    category: "Classes",
    q: "How big are the live batches?",
    a: "Every cohort is capped at up to 10 learners so each student gets active speaking time, personalized feedback, and real two-way interaction with the instructor.",
  },
  {
    category: "Classes",
    q: "How do I join my live classes after enrolling?",
    a: "Once enrolled, your personal student dashboard displays your full batch schedule, upcoming class dates, and one-click join links — plus email reminders before sessions start.",
  },
  {
    category: "Classes",
    q: "Are classes live or pre-recorded?",
    a: "All cohorts are conducted live with an instructor so you can practice speaking, ask questions in real time, and get direct feedback during every session.",
  },
  {
    category: "Classes",
    q: "Do you track attendance for my batch?",
    a: "Yes. Teachers mark attendance for each session and you can view your full attendance history and overall rate anytime from your student dashboard.",
  },
  {
    category: "Courses & Exams",
    q: "Which languages and exams do you cover?",
    a: "We offer structured live programs in French, English, German, and Spanish — including exam preparation tracks such as IELTS, TOEFL, DELF, TEF Canada, Goethe, and DELE.",
  },
  {
    category: "Courses & Exams",
    q: "What proficiency levels do you teach?",
    a: "Our curriculum spans CEFR levels from A1 (complete beginner) through C2 (advanced mastery), along with focused exam preparation and spoken fluency programs.",
  },
  {
    category: "Courses & Exams",
    q: "What if a course I want is marked Coming Soon?",
    a: "Courses marked Coming Soon are opening new cohorts shortly. You can review the course details now and reach out through our Contact page to request a demo or be notified when seats open.",
  },
  {
    category: "Payments & Access",
    q: "What payment methods are accepted?",
    a: "Payments are processed securely through Cashfree in INR, supporting UPI, debit/credit cards, net banking, and wallets.",
  },
  {
    category: "Payments & Access",
    q: "When do I get access after completing payment?",
    a: "Access is unlocked automatically right after your payment is verified. Your enrolled course, batch schedule, and live class links immediately appear in your student dashboard.",
  },
];

const BUBBLE_SPECS = [
  { left: "24%", size: 7, delay: "0ms" },
  { left: "52%", size: 9, delay: "120ms" },
  { left: "78%", size: 6, delay: "220ms" },
];

function BubbleBurst({ triggerKey }: { triggerKey: number }) {
  if (triggerKey === 0) return null;
  return (
    <span
      key={triggerKey}
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-x-0 -top-1 h-2 overflow-visible z-50"
    >
      {BUBBLE_SPECS.map((b, i) => (
        <span
          key={i}
          className="eb-pop-bubble absolute top-0 rounded-full border border-white/60 bg-white/15"
          style={{
            left: b.left,
            width: b.size,
            height: b.size,
            animationDelay: b.delay,
          }}
        />
      ))}
    </span>
  );
}

export default function FaqSection() {
  const [activeCategory, setActiveCategory] = useState<FaqCategory>("Enrollment");
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  const [tagBurst, setTagBurst] = useState<{ category: FaqCategory; count: number }>({
    category: "Enrollment",
    count: 0,
  });
  const [faqBurst, setFaqBurst] = useState<{ question: string; count: number }>({
    question: "",
    count: 0,
  });

  const visibleFaqs = useMemo(
    () => FAQS.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const handleTagClick = (category: FaqCategory) => {
    setActiveCategory(category);
    setOpenQuestion(null);
    setTagBurst((prev) => ({ category, count: prev.count + 1 }));
  };

  const handleFaqToggle = (question: string) => {
    if (openQuestion === question) {
      setOpenQuestion(null);
      return;
    }
    setOpenQuestion(question);
    setFaqBurst((prev) => ({ question, count: prev.count + 1 }));
  };

  return (
    <section
      aria-labelledby="faq-heading"
      className="relative py-10 sm:py-14 overflow-x-clip"
    >
      {/* Subtle Deep-Sea Jellyfish & Ambient Bubbles */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        <svg
          viewBox="0 0 90 140"
          className="eb-jelly absolute bottom-12 left-4 sm:left-12 w-16 sm:w-20 opacity-30"
          style={{ ["--dur" as string]: "7.6s", ["--delay" as string]: "-3s" }}
        >
          <path
            d="M14 56 C14 22 76 22 76 56 C68 64 56 58 45 64 C34 58 22 64 14 56 Z"
            fill="#8FC9B6"
            fillOpacity="0.4"
            stroke="#D1FAE5"
            strokeOpacity="0.6"
            strokeWidth="1.4"
          />
          <g
            stroke="#A7F3D0"
            strokeOpacity="0.45"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M26 62 Q20 90 28 118 Q32 128 25 136" />
            <path d="M45 64 Q51 92 43 122 Q40 130 46 138" />
            <path d="M64 62 Q70 90 62 118 Q58 128 65 136" />
          </g>
        </svg>

        {[
          { left: "14%", bottom: "18%", size: 10, dur: "11s", delay: "-1s" },
          { left: "32%", bottom: "6%", size: 7, dur: "9s", delay: "-4s" },
          { left: "82%", bottom: "20%", size: 11, dur: "12s", delay: "-6s" },
          { left: "92%", bottom: "8%", size: 8, dur: "8.5s", delay: "-2s" },
        ].map((b, i) => (
          <span
            key={i}
            className="eb-bubble absolute rounded-full border border-sky-100/50 bg-sky-100/20"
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
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Consistent Centered Header */}
        <div className="max-w-2xl mx-auto text-center space-y-2 mb-7 sm:mb-8">
          <RevealPart variant="fade-up">
            <h2
              id="faq-heading"
              className="font-black text-white tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+2vw,2.5rem)]"
            >
              Frequently Asked Questions
            </h2>
          </RevealPart>
          <RevealPart variant="fade-up" delay={70}>
            <p className="text-sm sm:text-base text-sky-100/85 leading-relaxed">
              Quick answers about courses, live cohorts, and getting started.
            </p>
          </RevealPart>
        </div>

        {/* Desktop: Left Tags | Right Exclusive FAQ Accordion */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Topic Tags (clean 2x2 grid on mobile, vertical list on desktop) */}
          <div
            role="group"
            aria-label="Filter FAQs by topic"
            className="lg:col-span-4 grid grid-cols-2 lg:flex lg:flex-col gap-2.5"
          >
            {FAQ_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              const isBursting = tagBurst.category === category && tagBurst.count > 0;
              const count = FAQS.filter((f) => f.category === category).length;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleTagClick(category)}
                  className={`relative min-h-[46px] flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 lg:py-3.5 rounded-2xl text-left text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                    isBursting ? "z-30" : "z-0"
                  } ${
                    active
                      ? "bg-white text-[#09265D] border-white shadow-md shadow-black/15"
                      : "bg-white/[0.07] text-sky-100 border-white/15 hover:bg-white/[0.14] hover:border-white/30"
                  }`}
                >
                  {isBursting && <BubbleBurst triggerKey={tagBurst.count} />}
                  <span className="leading-tight">{category}</span>
                  <span
                    className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      active
                        ? "bg-[#1953D1]/10 text-[#1953D1]"
                        : "bg-white/10 text-sky-200"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Column: Exclusive Accordion Items with Bubble Burst */}
          <div className="lg:col-span-8 space-y-3">
            {visibleFaqs.map((item) => {
              const isOpen = openQuestion === item.q;
              const isBursting = faqBurst.question === item.q && faqBurst.count > 0;
              return (
                <div
                  key={item.q}
                  className={`relative rounded-2xl border transition-colors backdrop-blur-md ${
                    isBursting ? "z-30" : "z-0"
                  } ${
                    isOpen
                      ? "bg-white/[0.12] border-sky-300/45"
                      : "bg-white/[0.06] border-white/15 hover:bg-white/[0.1] hover:border-white/25"
                  }`}
                >
                  {isBursting && <BubbleBurst triggerKey={faqBurst.count} />}

                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => handleFaqToggle(item.q)}
                    className="w-full flex items-center gap-3 px-5 py-4 text-left font-bold text-sm sm:text-base text-white cursor-pointer rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                  >
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-4 h-4 text-sky-300 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-0" : "-rotate-90"
                      }`}
                    />
                    <span className="flex-1 min-w-0">{item.q}</span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pl-12 text-sm text-sky-100/90 leading-relaxed">
                      <p>{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
