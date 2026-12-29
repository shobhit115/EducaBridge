import React from "react";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import RevealPart from "@/app/(website)/courses/RevealPart";
import { getLanguageVisual } from "@/features/courses/constants/language-visuals";

interface LanguageItem {
  id: string;
  name: string;
  shortHook: string;
  levelRange: string;
  symbolAlt: string;
}

const LANGUAGES: LanguageItem[] = [
  {
    id: "French",
    name: "French Language",
    shortHook: "Conversational fluency & DELF / TEF Canada readiness.",
    levelRange: "A1 – B2",
    symbolAlt: "French landmark illustration",
  },
  {
    id: "English",
    name: "English Fluency",
    shortHook: "Public speaking, business articulation & IELTS 7+ mastery.",
    levelRange: "Foundation – Pro",
    symbolAlt: "English landmark illustration",
  },
  {
    id: "German",
    name: "German Language",
    shortHook: "Goethe CEFR framework for European study & engineering.",
    levelRange: "A1 – B2",
    symbolAlt: "German landmark illustration",
  },
  {
    id: "Spanish",
    name: "Spanish Language",
    shortHook: "High-energy speaking & official DELE / SIELE prep.",
    levelRange: "A1 – B2",
    symbolAlt: "Spanish landmark illustration",
  },
];

export default function ExploreLanguagesSection() {
  return (
    <section
      aria-labelledby="explore-languages-heading"
      className="py-10 sm:py-14 bg-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Consistent Centered Section Header */}
        <div className="max-w-2xl mx-auto text-center space-y-2 mb-7 sm:mb-8">
          <RevealPart variant="fade-up">
            <h2
              id="explore-languages-heading"
              className="font-black text-[#09265D] tracking-tight leading-tight text-[clamp(1.75rem,1.25rem+2vw,2.5rem)]"
            >
              Explore Our Languages
            </h2>
          </RevealPart>

          <RevealPart variant="fade-up" delay={70}>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Live small-group cohorts designed for real fluency and global certification.
            </p>
          </RevealPart>
        </div>

        {/* Modern 2x2 Editorial Grid with Right-Side Blended Landmark SVGs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {LANGUAGES.map((lang, idx) => {
            const visual = getLanguageVisual(lang.id);
            return (
              <RevealPart
                key={lang.id}
                variant="pop-in"
                delay={idx * 70}
                className="h-full"
              >
                <Link
                  href={`/courses?language=${encodeURIComponent(lang.id)}`}
                  className="block h-full rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2458CC] focus-visible:ring-offset-2"
                >
                  <article
                    className={`group relative h-full rounded-2xl sm:rounded-3xl border border-slate-200/80 ${visual.hoverBorder} ${visual.cardBg} p-5 sm:p-7 shadow-xs hover:shadow-xl hover:shadow-[#09265D]/[0.07] hover:-translate-y-1 transition-all duration-300 overflow-clip min-h-[185px] sm:min-h-[240px] flex items-stretch gap-3 sm:gap-4`}
                  >
                    {/* Left Content Column */}
                    <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between gap-4 sm:gap-5">
                      <div className="space-y-1.5 sm:space-y-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] sm:text-xs font-extrabold uppercase tracking-wider ${visual.accentText}`}
                          >
                            {visual.code}
                          </span>
                          <span
                            aria-hidden="true"
                            className="w-1 h-1 rounded-full bg-slate-300"
                          />
                          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
                            {lang.levelRange}
                          </span>
                        </div>

                        <h3 className="text-lg sm:text-2xl font-black text-[#09265D] group-hover:text-[#2458CC] transition-colors tracking-tight leading-snug">
                          {lang.name}
                        </h3>

                        <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed max-w-[28ch]">
                          {lang.shortHook}
                        </p>
                      </div>

                      <footer className="flex items-center flex-wrap gap-x-4 gap-y-2 pt-0.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full bg-[#09265D] ${visual.ctaHover} text-white text-xs font-bold transition-colors whitespace-nowrap`}
                        >
                          <span>Explore {lang.id}</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </span>

                        <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-slate-500 whitespace-nowrap">
                          <Users className="w-3.5 h-3.5 text-[#2458CC] shrink-0" />
                          Up to 10 / batch
                        </span>
                      </footer>
                    </div>

                    {/* Right-Side Seamlessly Integrated Landmark SVG */}
                    {visual.symbolSrc && (
                      <div className="relative z-0 w-24 min-[420px]:w-28 sm:w-44 lg:w-48 shrink-0 self-end -mr-2 sm:-mr-4 -mb-5 sm:-mb-7 flex items-end justify-end">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={visual.symbolSrc}
                          alt=""
                          width={200}
                          height={200}
                          className="w-full h-32 min-[420px]:h-36 sm:h-52 object-contain object-bottom transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.06]"
                        />
                      </div>
                    )}
                  </article>
                </Link>
              </RevealPart>
            );
          })}
        </div>

        {/* Consistent Centered Section CTA */}
        <RevealPart variant="fade-up" delay={140} className="mt-7 text-center">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-[#09265D] font-bold text-sm transition-colors"
          >
            <span>View All Courses</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </RevealPart>
      </div>
    </section>
  );
}
