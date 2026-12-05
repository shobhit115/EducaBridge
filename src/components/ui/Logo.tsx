import React from "react";
import Link from "next/link";
import Image from "next/image";

interface LogoProps {
  className?: string;
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  /** Optional override to keep text visible on mobile (e.g., inside a drawer or footer) */
  showTextOnMobile?: boolean;
}

export default function Logo({
  className = "",
  variant = "dark",
  size = "md",
  showTextOnMobile = false,
}: LogoProps) {
  const isLight = variant === "light";

  const sizeConfig = {
    sm: {
      imgClass: "h-7 w-auto",
      width: 36,
      height: 28,
      title: "text-base",
      subtitle: "text-[9px]",
    },
    md: {
      imgClass: "h-9 w-auto",
      width: 46,
      height: 36,
      title: "text-lg sm:text-[21px]",
      subtitle: "text-[10px]",
    },
    lg: {
      imgClass: "h-11 w-auto",
      width: 58,
      height: 44,
      title: "text-xl sm:text-2xl",
      subtitle: "text-[11px]",
    },
  }[size];

  return (
    <Link
      href="/"
      aria-label="EducaBridge Academy Homepage"
      className={`inline-flex items-center gap-2.5 group focus:outline-none select-none ${className}`}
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

      {/* Modern Two-Tone Brand Wordmark (Hidden on Mobile by Default) */}
      <div
        className={`${
          showTextOnMobile ? "flex" : "hidden sm:flex"
        } flex-col justify-center leading-none`}
      >
        <div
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
        </div>

        <span
          className={`mt-1 font-bold uppercase tracking-[0.24em] ${
            sizeConfig.subtitle
          } ${isLight ? "text-blue-200/80" : "text-slate-500"}`}
        >
          Academy
        </span>
      </div>
    </Link>
  );
}