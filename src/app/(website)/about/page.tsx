import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Layers,
  MessageSquare,
  Radio,
  TrendingUp,
  UserRound,
  Users,
  HeartHandshake,
} from "lucide-react";
import BridgeOverSeaSection from "@/components/website/home/BridgeOverSeaSection";
import RevealPart from "@/app/(website)/courses/RevealPart";
import StoryBridgeIllustration from "@/components/website/about/StoryBridgeIllustration";

export const metadata: Metadata = {
  title: "About Us | EducaBridge Academy",
  description:
    "Get to know EducaBridge Academy — Beyond Languages, Towards Opportunities. Learn, Practice, and Grow through live interactive language education from Delhi, India.",
};

const WHO_WE_ARE_HIGHLIGHTS = [
  {
    title: "Live Interactive Classes",
    description:
      "Real-time sessions built around active participation, dialogue, and guided practice.",
    icon: Radio,
  },
  {
    title: "Structured Learning Programmes",
    description:
      "Thoughtfully organised modules that take learners forward step by step with clarity.",
    icon: Layers,
  },
  {
    title: "Practical Communication",
    description:
      "Everyday speaking, listening, and expression designed for real-world confidence.",
    icon: MessageSquare,
  },
  {
    title: "Small-Batch Attention",
    description:
      "Focused group sizes so every learner has space to speak, ask, and receive feedback.",
    icon: Users,
  },
  {
    title: "Proficiency Exam Preparation",
    description:
      "Dedicated coaching for recognised international language proficiency examinations.",
    icon: Award,
  },
] as const;

const LEARNING_PRINCIPLES = [
  {
    number: "01",
    title: "Learn with Structure",
    description:
      "Follow a guided learning journey with clear progression.",
  },
  {
    number: "02",
    title: "Practice with Confidence",
    description:
      "Develop real communication skills through active participation.",
  },
  {
    number: "03",
    title: "Grow with Guidance",
    description:
      "Learn with teacher support, feedback, and personal attention.",
  },
  {
    number: "04",
    title: "Prepare for the World",
    description:
      "Build language proficiency for academic, professional, and international opportunities.",
  },
] as const;

const WHY_CHOOSE_ITEMS = [
  {
    title: "Interactive Live Classes",
    description:
      "Engage directly with instructors and peers in dynamic online classrooms instead of passive recordings.",
    icon: Radio,
  },
  {
    title: "Small Learning Batches",
    description:
      "Keep every session conversational with room for individual speaking time and thoughtful guidance.",
    icon: Users,
  },
  {
    title: "Practical Communication Focus",
    description:
      "Move beyond memorisation toward natural speaking, listening, reading, and writing you can actually use.",
    icon: MessageSquare,
  },
  {
    title: "Structured Proficiency Progression",
    description:
      "Build steadily from foundational concepts to confident fluency through a clear, organised pathway.",
    icon: TrendingUp,
  },
  {
    title: "Exam Preparation",
    description:
      "Prepare purposefully for recognised language proficiency exams with focused practice and strategy.",
    icon: Award,
  },
  {
    title: "Supportive Learning Environment",
    description:
      "Grow in a welcoming space designed to make asking questions, practicing, and improving feel natural.",
    icon: HeartHandshake,
  },
] as const;

const CULTURE_SYMBOLS = [
  { name: "French", src: "/illustrations/French-symbol.svg" },
  { name: "English", src: "/illustrations/English-symbol.svg" },
  { name: "German", src: "/illustrations/German-symbol.svg" },
  { name: "Spanish", src: "/illustrations/spanish-symbol.svg" },
] as const;

export default function AboutPage() {
  return (
    <div className="bg-white overflow-x-clip">
      {/* Clean Header Banner */}
      <section className="relative bg-[#1953d1] text-white py-10 sm:py-14 overflow-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-white/10 blur-3xl"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <RevealPart immediate variant="fade-up" delay={0}>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-200 mb-3">
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
                <span className="text-blue-300/60">/</span>
                <span className="text-white font-bold">About Us</span>
              </div>
            </RevealPart>

            <RevealPart immediate variant="fade-up" delay={60}>
              <h1 className="font-black text-white tracking-tight leading-tight text-[clamp(2rem,1.4rem+2.5vw,3rem)]">
                About EducaBridge Academy
              </h1>
            </RevealPart>

            <RevealPart immediate variant="fade-up" delay={120}>
              <p className="mt-3 text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
                Empowering learners, building futures, and bridging cultures
                through world-class interactive education.
              </p>
            </RevealPart>
          </div>
        </div>
      </section>

      {/* Section 2 — Our Story */}
      <section
        aria-labelledby="our-story-heading"
        className="py-16 sm:py-24 bg-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Animated Bridge Illustration Column */}
            <div className="lg:col-span-5 order-2 lg:order-1">
              <RevealPart variant="slide-right">
                <StoryBridgeIllustration />
              </RevealPart>
            </div>

            {/* Editorial Narrative Column */}
            <div className="lg:col-span-7 order-1 lg:order-2 space-y-6">
              <RevealPart variant="fade-up" className="space-y-4">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#2458CC]">
                  Our Story
                </p>
                <h2
                  id="our-story-heading"
                  className="font-black text-[#09265D] tracking-tight leading-[1.14] text-[clamp(1.75rem,1.25rem+2vw,2.6rem)]"
                >
                  A Bridge Between Languages and Opportunities
                </h2>
              </RevealPart>

              <RevealPart
                variant="fade-up"
                delay={80}
                className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl"
              >
                <p>
                  EducaBridge Academy was created with a simple belief: language
                  should connect people, not limit them. We aim to make language
                  learning accessible, engaging, and meaningful through
                  interactive classes, structured learning, and practical
                  communication.
                </p>
                <p>
                  Rooted in Delhi, India and built for an increasingly connected
                  world, every lesson is shaped around our core rhythm —{" "}
                  <strong className="font-bold text-[#09265D]">
                    Learn &middot; Practice &middot; Grow
                  </strong>{" "}
                  — turning steady daily effort into lasting cultural and
                  communicative confidence.
                </p>
              </RevealPart>

              <RevealPart variant="fade-up" delay={140}>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200/80 max-w-xl">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Established
                    </dt>
                    <dd className="mt-1 text-base font-extrabold text-[#09265D]">
                      2026
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Based In
                    </dt>
                    <dd className="mt-1 text-base font-extrabold text-[#09265D]">
                      Delhi, India
                    </dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Format
                    </dt>
                    <dd className="mt-1 text-base font-extrabold text-[#09265D]">
                      Live Online
                    </dd>
                  </div>
                </dl>
              </RevealPart>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3 — Who We Are */}
      <section
        aria-labelledby="who-we-are-heading"
        className="py-16 sm:py-24 bg-white border-t border-slate-100"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Left Editorial Summary & Global Languages Strip */}
            <div className="lg:col-span-5 space-y-8 lg:sticky lg:top-28">
              <RevealPart variant="fade-up" className="space-y-4">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#2458CC]">
                  Who We Are
                </p>
                <h2
                  id="who-we-are-heading"
                  className="font-black text-[#09265D] tracking-tight leading-[1.12] text-[clamp(1.75rem,1.25rem+2vw,2.55rem)]"
                >
                  Learning That Goes Beyond the Classroom
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-md">
                  An online language academy focused on interactive language
                  education and structured exam preparation.
                </p>
              </RevealPart>

              <RevealPart variant="fade-up" delay={90} className="space-y-4 pt-6 border-t border-slate-200/80">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Languages We Teach
                </p>
                <div className="grid grid-cols-4 gap-3 items-end">
                  {CULTURE_SYMBOLS.map((sym) => (
                    <Link
                      key={sym.name}
                      href={`/courses?language=${encodeURIComponent(sym.name)}`}
                      className="group flex flex-col items-center gap-1.5"
                    >
                      <div className="w-full h-14 flex items-end justify-center border-b border-slate-200/80 group-hover:border-[#2458CC] pb-1.5 transition-colors">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={sym.src}
                          alt=""
                          width={56}
                          height={56}
                          className="w-full h-full object-contain object-bottom transition-transform duration-300 group-hover:-translate-y-0.5"
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 group-hover:text-[#09265D] transition-colors">
                        {sym.name}
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="pt-1">
                  <Link
                    href="/courses"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2458CC] hover:text-[#09265D] transition-colors"
                  >
                    <span>Explore all courses</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </RevealPart>
            </div>

            {/* Right Ruled Editorial List */}
            <div className="lg:col-span-7 border-t border-slate-200/80">
              {WHO_WE_ARE_HIGHLIGHTS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <RevealPart key={item.title} variant="fade-up" delay={idx * 55}>
                    <div className="group py-6 border-b border-slate-200/80 flex items-start gap-5">
                      <Icon
                        className="w-5 h-5 text-[#2458CC] mt-1 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <h3 className="text-lg font-extrabold text-[#09265D] tracking-tight">
                          {item.title}
                        </h3>
                        <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xl">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </RevealPart>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4 — Our Mission & Vision */}
      <section
        aria-labelledby="mission-vision-heading"
        className="py-16 sm:py-24 bg-white border-t border-slate-100"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealPart variant="fade-up" className="mb-12 sm:mb-14">
            <h2
              id="mission-vision-heading"
              className="sr-only"
            >
              Our Mission &amp; Vision
            </h2>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#2458CC]">
              Purpose &amp; Direction
            </p>
          </RevealPart>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-slate-200/80 md:divide-x md:divide-slate-200/80">
            {/* Mission */}
            <RevealPart variant="fade-up" className="pt-8 pb-10 md:py-10 md:pr-12 lg:pr-16 border-b md:border-b-0 border-slate-200/80">
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    01
                  </span>
                  <span aria-hidden="true" className="h-px w-6 bg-[#2458CC]" />
                  <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#09265D]">
                    Our Mission
                  </h3>
                </div>
                <p className="text-xl sm:text-2xl lg:text-[26px] font-semibold tracking-[-0.02em] leading-[1.38] text-[#09265D] max-w-lg">
                  To make quality language education accessible, practical, and
                  engaging, helping learners build the confidence and skills to
                  communicate with the world.
                </p>
              </div>
            </RevealPart>

            {/* Vision */}
            <RevealPart variant="fade-up" delay={90} className="pt-10 md:py-10 md:pl-12 lg:pl-16">
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    02
                  </span>
                  <span aria-hidden="true" className="h-px w-6 bg-[#2458CC]" />
                  <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#09265D]">
                    Our Vision
                  </h3>
                </div>
                <p className="text-xl sm:text-2xl lg:text-[26px] font-semibold tracking-[-0.02em] leading-[1.38] text-[#09265D] max-w-lg">
                  To create a world where language is never a barrier to
                  education, professional growth, or cultural connection.
                </p>
              </div>
            </RevealPart>
          </div>
        </div>
      </section>

      {/* Section 5 — Our Approach to Learning */}
      <section
        aria-labelledby="approach-heading"
        className="py-16 sm:py-24 bg-white border-t border-slate-100"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mb-12 sm:mb-14">
            <div className="lg:col-span-7 space-y-3">
              <RevealPart variant="fade-up">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#2458CC]">
                  Our Approach
                </p>
              </RevealPart>
              <RevealPart variant="fade-up" delay={60}>
                <h2
                  id="approach-heading"
                  className="font-black text-[#09265D] tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+2vw,2.6rem)]"
                >
                  A Better Way to Learn a Language
                </h2>
              </RevealPart>
            </div>
            <RevealPart variant="fade-up" delay={100} className="lg:col-span-5">
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed lg:text-right">
                Four guiding principles shape every course, session, and
                interaction at EducaBridge Academy.
              </p>
            </RevealPart>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
            {LEARNING_PRINCIPLES.map((principle, idx) => (
              <RevealPart
                key={principle.number}
                variant="fade-up"
                delay={idx * 70}
              >
                <div className="group pt-5 border-t-2 border-slate-200 hover:border-[#2458CC] transition-colors duration-300 space-y-3">
                  <span className="block font-mono text-xs font-bold tracking-wider text-slate-400 group-hover:text-[#2458CC] transition-colors tabular-nums">
                    {principle.number}
                  </span>
                  <h3 className="text-lg font-extrabold text-[#09265D] tracking-tight">
                    {principle.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {principle.description}
                  </p>
                </div>
              </RevealPart>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6 — Why Choose EducaBridge? */}
      <section
        aria-labelledby="why-choose-heading"
        className="py-16 sm:py-24 bg-white border-t border-slate-100"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center space-y-3 mb-12 sm:mb-14">
            <RevealPart variant="fade-up">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#2458CC]">
                Why Choose EducaBridge?
              </p>
            </RevealPart>
            <RevealPart variant="fade-up" delay={60}>
              <h2
                id="why-choose-heading"
                className="font-black text-[#09265D] tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+2vw,2.6rem)]"
              >
                Designed Around Your Growth
              </h2>
            </RevealPart>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 max-w-6xl mx-auto">
            {WHY_CHOOSE_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <RevealPart key={item.title} variant="fade-up" delay={idx * 55}>
                  <div className="group flex items-start gap-4">
                    <span className="w-11 h-11 rounded-2xl bg-[#F2F6FF] border border-blue-100 text-[#2458CC] group-hover:bg-[#09265D] group-hover:border-[#09265D] group-hover:text-white flex items-center justify-center shrink-0 transition-colors duration-300">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-extrabold text-[#09265D] tracking-tight">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </RevealPart>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 7 — Meet the Founder */}
      <section
        aria-labelledby="meet-founder-heading"
        className="py-16 sm:py-24 bg-white border-t border-slate-100"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-16 items-start">
            {/* Editorial Portrait Placeholder */}
            <div className="md:col-span-4 flex justify-center md:justify-start">
              <RevealPart variant="scale-in" className="w-full max-w-[280px]">
                <figure className="space-y-3">
                  <div className="aspect-[4/5] rounded-2xl bg-[#F5F6F8] flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <UserRound
                      className="w-10 h-10 text-slate-300 stroke-[1.5]"
                      aria-hidden="true"
                    />
                    <p className="text-xs font-medium text-slate-400">
                      [Founder Photograph]
                    </p>
                  </div>
                  <figcaption className="text-center md:text-left">
                    <p className="text-sm font-bold text-[#09265D]">
                      [Founder Name]
                    </p>
                    <p className="text-xs text-slate-500">
                      [Designation &mdash; Founder, EducaBridge Academy]
                    </p>
                  </figcaption>
                </figure>
              </RevealPart>
            </div>

            {/* Founder Introduction & Letter-Style Pull Quote */}
            <div className="md:col-span-8 space-y-6">
              <RevealPart variant="fade-up" className="space-y-3 text-center md:text-left">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#2458CC]">
                  Meet the Founder
                </p>
                <h2
                  id="meet-founder-heading"
                  className="font-black text-[#09265D] tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+2vw,2.5rem)]"
                >
                  The Vision Behind EducaBridge
                </h2>
              </RevealPart>

              <RevealPart variant="fade-up" delay={70} className="space-y-7">
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl text-center md:text-left">
                  [Placeholder: Add a short, authentic introduction about the
                  founder&apos;s motivation for starting EducaBridge Academy in
                  Delhi, India in 2026.]
                </p>

                <blockquote className="relative pt-6 border-t border-slate-200/80 space-y-5">
                  <span
                    aria-hidden="true"
                    className="block font-serif text-5xl leading-[0.5] text-[#2458CC]/30 select-none"
                  >
                    &ldquo;
                  </span>
                  <p className="text-lg sm:text-xl lg:text-[22px] font-medium text-[#09265D] leading-[1.55] tracking-[-0.01em] max-w-2xl">
                    [Placeholder: Share a personal founder message on making
                    language learning meaningful, supportive, and accessible for
                    learners everywhere.]
                  </p>
                  <footer className="pt-1 flex items-center gap-3 text-xs">
                    <span aria-hidden="true" className="h-px w-6 bg-slate-300" />
                    <span className="font-bold text-[#09265D]">
                      [Founder Name]
                    </span>
                    <span className="text-slate-400">&middot;</span>
                    <span className="text-slate-500">
                      [Designation], EducaBridge Academy
                    </span>
                  </footer>
                </blockquote>
              </RevealPart>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8 — Final About Page CTA */}
      <section
        aria-labelledby="about-cta-heading"
        className="py-16 sm:py-24 bg-white border-t border-slate-100 text-center"
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <RevealPart variant="fade-up">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#2458CC]">
              Start Your Journey
            </p>
          </RevealPart>

          <RevealPart variant="fade-up" delay={60}>
            <h2
              id="about-cta-heading"
              className="font-black text-[#09265D] tracking-tight leading-[1.12] text-[clamp(1.85rem,1.3rem+2.2vw,2.75rem)]"
            >
              Your Next Opportunity Starts with a New Language.
            </h2>
          </RevealPart>

          <RevealPart variant="fade-up" delay={110}>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto">
              Take the first step towards building confidence, connecting with
              new cultures, and discovering opportunities around the world.
            </p>
          </RevealPart>

          <RevealPart variant="fade-up" delay={160}>
            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href="/courses"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#2458CC] hover:bg-[#09265D] text-white text-sm font-bold shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
              >
                <span>Explore Courses</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white hover:bg-slate-50 text-[#09265D] border border-slate-300 text-sm font-bold transition-colors"
              >
                <span>Get in Touch</span>
              </Link>
            </div>
          </RevealPart>
        </div>
      </section>

      {/* Preserved Bridge Section */}
      <BridgeOverSeaSection blendToDeep />
    </div>
  );
}
