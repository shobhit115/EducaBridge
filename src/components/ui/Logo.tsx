import React from "react";
import Link from "next/link";
import Image from "next/image";

interface LogoProps {
  className?: string;
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  /** Show brand name wordmark on mobile screens (defaults to true) */
  showTextOnMobile?: boolean;
}

export default function Logo({
  className = "",
  variant = "dark",
  size = "md",
  showTextOnMobile = true,
}: LogoProps) {
  const isLight = variant === "light";

  const sizeConfig = {
    sm: {
      imgClass: "h-7 w-auto",
      width: 40,
      height: 28,
      gap: "gap-2",
      title: "text-[15px] sm:text-base",
      subtitle: "text-[8.5px] sm:text-[9px] tracking-[0.2em] sm:tracking-[0.22em]",
    },
    md: {
      imgClass: "h-7 min-[380px]:h-8 sm:h-9 w-auto",
      width: 51,
      height: 36,
      gap: "gap-2 sm:gap-2.5",
      title: "text-[15px] min-[380px]:text-[17px] sm:text-[21px]",
      subtitle: "text-[8px] min-[380px]:text-[9px] sm:text-[10px] tracking-[0.2em] sm:tracking-[0.24em]",
    },
    lg: {
      imgClass: "h-10 sm:h-11 w-auto",
      width: 62,
      height: 44,
      gap: "gap-2.5",
      title: "text-xl sm:text-2xl",
      subtitle: "text-[10px] sm:text-[11px] tracking-[0.22em] sm:tracking-[0.24em]",
    },
  }[size];

  return (
    <Link
      href="/"
      aria-label="EducaBridge Academy Homepage"
      className={`inline-flex items-center ${sizeConfig.gap} shrink-0 group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 ${
        isLight
          ? "focus-visible:outline-blue-300"
          : "focus-visible:outline-[#2458CC]"
      } select-none ${className}`}
    >
      {/* Standalone Emblem Icon */}
      <Image
        src="/logo.svg"
        alt="EducaBridge Academy Logo"
        width={sizeConfig.width}
        height={sizeConfig.height}
        priority
        className={`${sizeConfig.imgClass} shrink-0 object-contain transition-transform duration-300 ease-out group-hover:scale-105 ${
          isLight ? "brightness-0 invert" : ""
        }`}
      />

      {/* Modern Two-Tone Brand Wordmark */}
      <div
        className={`${
          showTextOnMobile ? "flex" : "hidden sm:flex"
        } flex-col justify-center leading-none whitespace-nowrap`}
      >
        <span
          className={`font-extrabold tracking-[-0.03em] font-sans flex items-baseline ${sizeConfig.title}`}
        >
          <span className={isLight ? "text-white" : "text-[#09265D]"}>
            Educa
          </span>
          <span
            className={
              isLight
                ? "text-blue-300"
                : "text-transparent bg-clip-text bg-gradient-to-r from-[#2458CC] to-[#3B82F6]"
            }
          >
            Bridge
          </span>
        </span>

        <span
          className={`mt-0.5 sm:mt-1 font-bold uppercase ${sizeConfig.subtitle} ${
            isLight ? "text-blue-200/80" : "text-slate-500"
          }`}
        >
          Academy
        </span>
      </div>
    </Link>
  );
}