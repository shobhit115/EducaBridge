import React from "react";
import HeroSection from "@/components/website/home/HeroSection";
import ExploreLanguagesSection from "@/components/website/home/ExploreLanguagesSection";
import HowLiveLearningWorksSection from "@/components/website/home/HowLiveLearningWorksSection";
import MissionSection from "@/components/website/home/MissionSection";
import BridgeOverSeaSection from "@/components/website/home/BridgeOverSeaSection";
import StatsSection from "@/components/website/home/StatsSection";
import TestimonialsSection from "@/components/website/home/TestimonialsSection";
import FaqSection from "@/components/website/home/FaqSection";
import CtaBanner from "@/components/website/home/CtaBanner";

export const dynamic = "force-static";

export default function HomePage() {
  return (
    <div className="bg-white overflow-x-clip">
      {/* Above Water */}
      <HeroSection />
      <ExploreLanguagesSection />
      <HowLiveLearningWorksSection />
      <MissionSection />

      {/* Bridge Crossing Over the Sea */}
      <BridgeOverSeaSection />

      {/* Underwater Journey (continuous depth gradient to the dark sea floor) */}
      <div className="bg-[linear-gradient(180deg,#1953D1_0%,#1445B5_22%,#0F348C_50%,#0A2362_78%,#071842_100%)] text-white overflow-x-clip">
        <StatsSection />
        <TestimonialsSection />
        <FaqSection />
        <CtaBanner />
      </div>
    </div>
  );
}
