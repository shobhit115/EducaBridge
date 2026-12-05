import React from "react";
import HeroSection from "@/components/website/home/HeroSection";
import MissionSection from "@/components/website/home/MissionSection";
import StatsSection from "@/components/website/home/StatsSection";
import CtaBanner from "@/components/website/home/CtaBanner";

export default function HomePage() {
  return (
    <div className="bg-white overflow-hidden">
      <HeroSection />
      <MissionSection />
      <StatsSection />
      <CtaBanner />
    </div>
  );
}