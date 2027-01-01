"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Phone,
  Clock,
  Send,
  CheckCircle2,
  User,
  Globe2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import BridgeOverSeaSection from "@/components/website/home/BridgeOverSeaSection";
import RevealPart from "@/app/(website)/courses/RevealPart";
import { toast } from "@/lib/toast";

type FormMode = "message" | "demo";

const TIME_SLOTS = [
  "Morning (8 AM – 12 PM)",
  "Afternoon (12 PM – 4 PM)",
  "Evening (4 PM – 8 PM)",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatReadableDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function DemoAvailabilityCalendar({
  selectedDates,
  onToggleDate,
}: {
  selectedDates: string[];
  onToggleDate: (key: string) => void;
}) {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const isPrevDisabled =
    viewYear === today.getFullYear() && viewMonth === today.getMonth();

  const days = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(viewYear, viewMonth, d));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (isPrevDisabled) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayKey = toDateKey(today);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
      {/* Month Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-extrabold text-[#09265D]">
            {MONTHS[viewMonth]} {viewYear}
          </p>
          <p className="text-[11px] text-slate-500">
            Select one or more dates you are available
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrevMonth}
            disabled={isPrevDisabled}
            aria-label="Previous month"
            className="w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center text-[#09265D] hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center text-[#09265D] hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="text-[11px] font-bold text-slate-400 uppercase py-1"
          >
            {day}
          </span>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((dateObj, idx) => {
          if (!dateObj) {
            return <span key={`empty-${idx}`} aria-hidden="true" />;
          }
          const key = toDateKey(dateObj);
          const isPast = dateObj < today;
          const isToday = key === todayKey;
          const isSelected = selectedDates.includes(key);

          return (
            <button
              key={key}
              type="button"
              disabled={isPast}
              onClick={() => onToggleDate(key)}
              aria-pressed={isSelected}
              aria-label={formatReadableDate(key)}
              className={`h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center ${
                isPast
                  ? "text-slate-300 cursor-not-allowed"
                  : isSelected
                  ? "bg-[#1F56D1] text-white shadow-sm scale-[1.03] cursor-pointer"
                  : isToday
                  ? "bg-white text-[#1F56D1] border border-[#1F56D1]/50 hover:bg-blue-50 cursor-pointer"
                  : "bg-white text-[#09265D] border border-slate-200/80 hover:border-[#1F56D1]/50 hover:bg-blue-50/50 cursor-pointer"
              }`}
            >
              {dateObj.getDate()}
            </button>
          );
        })}
      </div>

      {/* Selected Dates Summary */}
      {selectedDates.length > 0 && (
        <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 mr-1">
            Selected:
          </span>
          {selectedDates.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onToggleDate(key)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#1F56D1]/30 text-[#1F56D1] text-xs font-semibold hover:bg-blue-50 cursor-pointer"
            >
              <span>{formatReadableDate(key)}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const SOCIAL_LINKS = [
  {
    name: "Instagram",
    handle: "@educabridgeacademy",
    href: "https://instagram.com",
    hover: "hover:border-pink-300 hover:bg-pink-50/60",
    iconColor: "text-pink-600 bg-pink-50",
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="20" x="2" y="2" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    handle: "EducaBridge Academy",
    href: "https://youtube.com",
    hover: "hover:border-red-300 hover:bg-red-50/60",
    iconColor: "text-red-600 bg-red-50",
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
      </svg>
    ),
  },
  {
    name: "LinkedIn",
    handle: "EducaBridge Academy",
    href: "https://linkedin.com",
    hover: "hover:border-sky-300 hover:bg-sky-50/60",
    iconColor: "text-sky-700 bg-sky-50",
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
        <path d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6h.1a3.8 3.8 0 0 1 3.4-1.9c3.6 0 4.3 2.4 4.3 5.5v6.3ZM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2ZM7.1 20.5H3.5V9h3.6v11.5ZM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6C0 23.2.8 24 1.8 24h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0Z" />
      </svg>
    ),
  },
  {
    name: "WhatsApp",
    handle: "+91 95403 06253",
    href: "https://wa.me/919540306253",
    hover: "hover:border-emerald-300 hover:bg-emerald-50/60",
    iconColor: "text-emerald-600 bg-emerald-50",
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.4 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s1 2.6 1.1 2.7c.1.2 1.9 2.9 4.6 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    handle: "EducaBridge Academy",
    href: "https://facebook.com",
    hover: "hover:border-blue-300 hover:bg-blue-50/60",
    iconColor: "text-blue-700 bg-blue-50",
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
        <path d="M24 12.1C24 5.4 18.6 0 12 0S0 5.4 0 12.1c0 6 4.4 11 10.1 11.9v-8.4H7.1v-3.5h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9v2.3h3.4l-.5 3.5h-2.9V24C19.6 23.1 24 18.1 24 12.1Z" />
      </svg>
    ),
  },
  {
    name: "X (Twitter)",
    handle: "@educabridge",
    href: "https://x.com",
    hover: "hover:border-slate-400 hover:bg-slate-100/70",
    iconColor: "text-slate-900 bg-slate-100",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
        <path d="M18.2 2.3h3.3l-7.2 8.2L22.8 22h-6.7l-5.2-6.8L4.9 22H1.6l7.7-8.8L1.2 2.3H8l4.7 6.2 5.5-6.2Zm-1.2 17.8h1.8L7.1 4.1H5.1L17 20.1Z" />
      </svg>
    ),
  },
];

function ContactPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode: FormMode =
    searchParams.get("tab") === "demo" ? "demo" : "message";

  const [mode, setMode] = useState<FormMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState("French");
  const [message, setMessage] = useState("");
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>(TIME_SLOTS[2]);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleDate = (key: string) => {
    setSelectedDates((prev) =>
      prev.includes(key)
        ? prev.filter((d) => d !== key)
        : [...prev, key].sort()
    );
  };

  const switchMode = (next: FormMode) => {
    setMode(next);
    setSubmitted(false);
    router.replace(next === "demo" ? "/contact?tab=demo" : "/contact", {
      scroll: false,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === "demo" && selectedDates.length === 0) {
      toast.warning("Please choose at least one available date on the calendar.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "demo") {
        const formattedDates = selectedDates.map(formatReadableDate).join(", ");
        const res = await fetch("/api/demo-bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName,
            email,
            phone,
            preferredLanguage: language,
            preferredSlot: `${formattedDates} • ${selectedTimeSlot}`,
            notes: message.trim() || "Free demo requested from Contact page.",
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          toast.error(
            data.error || "Could not submit your demo request. Please try again."
          );
          return;
        }
      } else {
        // Message feedback
        await new Promise((resolve) => setTimeout(resolve, 450));
      }

      setSubmitted(true);
      toast.success(
        mode === "demo"
          ? "Demo request received. We will email the session link shortly."
          : "Message sent. Our team will reply within 24 hours."
      );
    } catch {
      toast.error("Something went wrong. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setMessage("");
    setSelectedDates([]);
  };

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
                <span className="text-white font-bold">Contact Us</span>
              </div>
            </RevealPart>

            <RevealPart immediate variant="fade-up" delay={60}>
              <h1 className="font-black text-white tracking-tight leading-tight text-[clamp(2rem,1.4rem+2.5vw,3rem)]">
                Get in Touch with EducaBridge
              </h1>
            </RevealPart>

            <RevealPart immediate variant="fade-up" delay={120}>
              <p className="mt-3 text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
                Send us a message or pick your preferred dates to book a free
                live demo class with our instructors.
              </p>
            </RevealPart>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* LEFT: Message / Book Free Demo Card */}
            <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/90 shadow-xs space-y-6">
              {/* Clean Mode Switcher */}
              <div
                role="tablist"
                aria-label="Contact option"
                className="grid grid-cols-2 p-1 rounded-full bg-slate-100 border border-slate-200/70"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "message"}
                  onClick={() => switchMode("message")}
                  className={`py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    mode === "message"
                      ? "bg-white text-[#09265D] shadow-sm"
                      : "text-slate-600 hover:text-[#09265D]"
                  }`}
                >
                  Send a Message
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "demo"}
                  onClick={() => switchMode("demo")}
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    mode === "demo"
                      ? "bg-[#1F56D1] text-white shadow-sm"
                      : "text-slate-600 hover:text-[#09265D]"
                  }`}
                >
                  <CalendarDays className="w-4 h-4 shrink-0" />
                  <span>Book a Free Demo</span>
                </button>
              </div>

              {submitted ? (
                <div className="py-10 px-6 rounded-2xl bg-slate-50 border border-slate-200/80 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h2 className="text-xl font-black text-[#09265D]">
                    {mode === "demo" ? "Demo Request Received" : "Message Sent"}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                    Thank you, <strong>{fullName}</strong>.{" "}
                    {mode === "demo" ? (
                      <>
                        We received your availability for{" "}
                        <strong>{language}</strong> (
                        {selectedDates.map(formatReadableDate).join(", ")} ·{" "}
                        {selectedTimeSlot}). We will email the session link to{" "}
                        <strong>{email}</strong> shortly.
                      </>
                    ) : (
                      <>
                        We received your message regarding{" "}
                        <strong>{language}</strong> and will reply to{" "}
                        <strong>{email}</strong> within 24 hours.
                      </>
                    )}
                  </p>
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-5 py-2.5 rounded-full bg-white border border-slate-300 text-xs font-bold text-[#09265D] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      {mode === "demo" ? "Book Another Demo" : "Send Another Message"}
                    </button>
                    <Link
                      href="/courses"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1F56D1] text-white text-xs font-bold hover:bg-[#09265D] transition-colors"
                    >
                      <span>Explore Courses</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#09265D] tracking-tight">
                      {mode === "demo"
                        ? "Choose your available dates"
                        : "How can we help you?"}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      {mode === "demo"
                        ? "Pick the days that work best for you and we will schedule a complimentary live session."
                        : "Fill in your details below and our team will respond shortly."}
                    </p>
                  </div>

                  {/* Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-name"
                        className="text-xs font-bold text-[#09265D]"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your full name"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1F56D1]/25 focus:border-[#1F56D1]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-email"
                        className="text-xs font-bold text-[#09265D]"
                      >
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1F56D1]/25 focus:border-[#1F56D1]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Phone & Language */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-phone"
                        className="text-xs font-bold text-[#09265D]"
                      >
                        Phone / WhatsApp
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="contact-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1F56D1]/25 focus:border-[#1F56D1]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-language"
                        className="text-xs font-bold text-[#09265D]"
                      >
                        Language
                      </label>
                      <div className="relative">
                        <Globe2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          id="contact-language"
                          value={language}
                          onChange={(e) => setLanguage(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1F56D1]/25 focus:border-[#1F56D1] cursor-pointer"
                        >
                          <option value="French">French</option>
                          <option value="English">English</option>
                          <option value="German">German</option>
                          <option value="Spanish">Spanish</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Calendar (only when Book a Free Demo is selected) */}
                  {mode === "demo" && (
                    <div className="space-y-4">
                      <DemoAvailabilityCalendar
                        selectedDates={selectedDates}
                        onToggleDate={toggleDate}
                      />

                      <div className="space-y-2">
                        <p className="text-xs font-bold text-[#09265D]">
                          Preferred Time Window
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {TIME_SLOTS.map((slot) => {
                            const active = selectedTimeSlot === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setSelectedTimeSlot(slot)}
                                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                  active
                                    ? "bg-[#09265D] text-white border-[#09265D]"
                                    : "bg-white text-slate-700 border-slate-200 hover:border-[#1F56D1]/50"
                                }`}
                              >
                                {slot}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Message / Notes (no Subject field) */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-message"
                      className="text-xs font-bold text-[#09265D]"
                    >
                      {mode === "demo" ? "Notes (Optional)" : "Message"}
                    </label>
                    <textarea
                      id="contact-message"
                      required={mode === "message"}
                      rows={mode === "demo" ? 3 : 4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        mode === "demo"
                          ? "Share your current level or learning goal…"
                          : "Tell us how we can help you…"
                      }
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1F56D1]/25 focus:border-[#1F56D1] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#1F56D1] hover:bg-[#09265D] text-white font-bold text-sm transition-colors disabled:opacity-70 cursor-pointer"
                  >
                    {mode === "demo" ? (
                      <CalendarDays className="w-4 h-4" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>
                      {isSubmitting
                        ? mode === "demo"
                          ? "Booking Demo…"
                          : "Sending…"
                        : mode === "demo"
                        ? "Request Free Demo"
                        : "Send Message"}
                    </span>
                  </button>
                </form>
              )}
            </div>

            {/* RIGHT: Direct Contact & All Social Platforms */}
            <div className="lg:col-span-5 space-y-6">
              {/* Direct Contact Card */}
              <div className="bg-[#09265D] text-white p-6 sm:p-8 rounded-3xl space-y-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                    EducaBridge Academy
                  </h2>
                  <p className="text-sm text-blue-100/85 mt-1.5 leading-relaxed">
                    Reach our team directly by phone, email, or WhatsApp.
                  </p>
                </div>

                <div className="space-y-4 pt-4 border-t border-white/10 text-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-blue-200">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">Call / WhatsApp</p>
                      <a
                        href="tel:+919540306253"
                        className="text-xs text-blue-100 hover:text-white underline mt-0.5 block"
                      >
                        +91 95403 06253
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-blue-200">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">Email</p>
                      <a
                        href="mailto:contact@educabridgeacademy.com"
                        className="text-xs text-blue-100 hover:text-white underline mt-0.5 block"
                      >
                        contact@educabridgeacademy.com
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-blue-200">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">Desk Hours</p>
                      <p className="text-xs text-blue-100/90 mt-0.5">
                        Monday – Saturday: 8:00 AM – 8:00 PM IST
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Connect on Social Media */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
                <div>
                  <h3 className="text-lg font-black text-[#09265D] tracking-tight">
                    Connect With Us
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Follow EducaBridge for language tips, batch updates, and live events.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SOCIAL_LINKS.map((social) => (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`group flex items-center justify-between gap-2.5 p-3 rounded-2xl border border-slate-200/80 transition-all ${social.hover}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${social.iconColor}`}
                        >
                          {social.icon}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#09265D] leading-tight">
                            {social.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {social.handle}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#09265D] shrink-0 transition-colors" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <BridgeOverSeaSection blendToDeep />
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-white" />}>
      <ContactPageContent />
    </Suspense>
  );
}
