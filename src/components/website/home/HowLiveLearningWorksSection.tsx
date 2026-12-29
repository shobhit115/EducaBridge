import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  LogIn,
  LayoutDashboard,
  Video,
  MessageSquare,
} from "lucide-react";
import RevealPart from "@/app/(website)/courses/RevealPart";

const STEPS = [
  {
    step: "01",
    icon: LogIn,
    title: "Log In & Enroll",
    description:
      "Sign in, pick your language course and batch, and complete enrollment securely.",
  },
  {
    step: "02",
    icon: LayoutDashboard,
    title: "Access Your Dashboard",
    description:
      "See your batch schedule, upcoming class dates, and timings in one place.",
  },
  {
    step: "03",
    icon: Video,
    title: "Join Live Classes",
    description:
      "Launch sessions in one click from your dashboard with timely email reminders.",
  },
  {
    step: "04",
    icon: MessageSquare,
    title: "Two-Way Interaction",
    description:
      "Learn in small cohorts of up to 10 students with direct speaking time and feedback.",
  },
];

export default function HowLiveLearningWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="py-10 sm:py-14 bg-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-2xl mx-auto text-center space-y-2 mb-7 sm:mb-8">
          <RevealPart variant="fade-up">
            <h2
              id="how-it-works-heading"
              className="font-black text-[#09265D] tracking-tight text-[clamp(1.75rem,1.25rem+2vw,2.5rem)]"
            >
              How Live Learning Works
            </h2>
          </RevealPart>

          <RevealPart variant="fade-up" delay={70}>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              A simple, structured path built around small cohorts and real conversation.
            </p>
          </RevealPart>
        </div>

        {/* Clean 4-Step Grid */}
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <li key={item.step} className="h-full">
                <RevealPart variant="fade-up" delay={idx * 70} className="h-full">
                  <article className="h-full rounded-2xl bg-white p-6 border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#2458CC] flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold tracking-widest text-slate-400">
                          {item.step}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-base font-extrabold text-[#09265D]">
                          {item.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </article>
                </RevealPart>
              </li>
            );
          })}
        </ol>

        {/* Simple CTA */}
        <RevealPart variant="fade-up" delay={140} className="mt-7 text-center">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2458CC] hover:bg-[#09265D] text-white font-bold text-sm transition-colors shadow-xs"
          >
            <span>Browse Available Courses</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </RevealPart>
      </div>
    </section>
  );
}
