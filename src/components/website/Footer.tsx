import React from "react";
import Link from "next/link";
import { MapPin, Mail, ArrowUpRight } from "lucide-react";
import Logo from "@/components/ui/Logo";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "All Courses", href: "/courses" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "Student Portal", href: "/signin" },
];

const languageLinks = [
  { label: "French (A1–B2)", href: "/courses?language=French" },
  { label: "English Communication", href: "/courses?language=English" },
  { label: "German (Goethe Prep)", href: "/courses?language=German" },
  { label: "Spanish (DELE Prep)", href: "/courses?language=Spanish" },
  { label: "IELTS / TOEFL Tracks", href: "/courses" },
];

const legalLinks = [
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Refund & Cancellation", href: "/refund-policy" },
  { label: "Student Code of Conduct", href: "/code-of-conduct" },
  { label: "Cookie Policy", href: "/cookies" },
];

interface FooterProps {
  showSeaFloor?: boolean;
}

export default function Footer({ showSeaFloor = false }: FooterProps) {
  return (
    <footer className="relative bg-[#040E26] text-white mt-auto overflow-x-clip">
      {/* Sea-floor Rocks, Kelp & Coral Transition on the Home Page */}
      {showSeaFloor && (
        <div
          aria-hidden="true"
          className="relative w-full bg-[#071842] leading-none select-none overflow-x-clip"
        >
          <svg
            viewBox="0 0 1440 170"
            preserveAspectRatio="xMidYMax slice"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-[110px] sm:h-[140px] lg:h-[170px] block"
          >
            {/* Swaying Kelp / Seaweed rising from the rocks */}
            <g className="eb-kelp" style={{ ["--dur" as string]: "6s", ["--delay" as string]: "0s" }}>
              <path
                d="M126 142 Q112 104 128 70 Q140 46 122 24"
                stroke="#2A6E6B"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M122 96 Q98 88 94 74 Q112 76 122 96 Z" fill="#3B8A84" fillOpacity="0.85" />
              <path d="M126 70 Q150 62 154 48 Q136 52 126 70 Z" fill="#3B8A84" fillOpacity="0.8" />
            </g>
            <g className="eb-kelp" style={{ ["--dur" as string]: "7s", ["--delay" as string]: "-2s" }}>
              <path
                d="M158 148 Q170 112 156 80 Q146 58 160 40"
                stroke="#1E5457"
                strokeWidth="5.5"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M160 106 Q180 96 184 82 Q168 86 160 106 Z" fill="#2A6E6B" fillOpacity="0.8" />
            </g>

            {/* Right-side Kelp Cluster */}
            <g className="eb-kelp" style={{ ["--dur" as string]: "6.4s", ["--delay" as string]: "-1s" }}>
              <path
                d="M1292 146 Q1308 106 1288 70 Q1276 46 1294 26"
                stroke="#2A6E6B"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M1292 98 Q1318 90 1322 76 Q1304 78 1292 98 Z" fill="#3B8A84" fillOpacity="0.85" />
              <path d="M1288 68 Q1264 58 1260 44 Q1278 48 1288 68 Z" fill="#3B8A84" fillOpacity="0.8" />
            </g>
            <g className="eb-kelp" style={{ ["--dur" as string]: "5.6s", ["--delay" as string]: "-3s" }}>
              <path
                d="M1258 150 Q1246 118 1258 92 Q1266 74 1256 60"
                stroke="#1E5457"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
            </g>

            {/* Subtle Coral Branches (muted EducaBridge tones) */}
            <g stroke="#B87E78" strokeWidth="5" strokeLinecap="round" fill="none" strokeOpacity="0.65">
              <path d="M362 142 V108" />
              <path d="M362 124 Q346 116 344 102" />
              <path d="M362 118 Q378 110 380 96" />
            </g>
            <g stroke="#7A94C9" strokeWidth="4.5" strokeLinecap="round" fill="none" strokeOpacity="0.5">
              <path d="M1044 146 V114" />
              <path d="M1044 130 Q1030 120 1028 106" />
              <path d="M1044 126 Q1060 118 1062 104" />
            </g>

            {/* Far Back Underwater Rock Ridge */}
            <path
              d="M0 170 V112 Q85 88 180 106 Q290 124 385 100 Q510 70 640 110 Q785 138 920 102 Q1050 68 1175 108 Q1310 132 1440 94 V170 Z"
              fill="#0A1F4A"
            />

            {/* Mid Layered Boulders & Seafloor Contour */}
            <path
              d="M0 170 V128 Q110 102 225 130 Q355 152 480 120 Q610 92 755 130 Q905 156 1045 122 Q1190 90 1325 126 Q1395 142 1440 124 V170 Z"
              fill="#061433"
            />

            {/* Distinct Sculpted Foreground Rocks */}
            <path
              d="M36 168 L68 124 Q102 108 144 122 L176 168 Z"
              fill="#0C2047"
            />
            <path
              d="M122 168 L142 140 Q168 130 198 142 L222 168 Z"
              fill="#081736"
            />
            <path
              d="M526 168 L554 136 Q590 122 628 138 L658 168 Z"
              fill="#0B1E42"
            />
            <path
              d="M1200 168 L1236 126 Q1282 106 1330 126 L1372 168 Z"
              fill="#0C2047"
            />
            <path
              d="M1332 168 L1358 138 Q1388 124 1424 140 L1440 168 Z"
              fill="#081736"
            />

            {/* Tiny Starfish resting on foreground rock */}
            <path
              d="M590 135 L593 141 L599 141 L594 145 L596 151 L590 147 L584 151 L586 145 L581 141 L587 141 Z"
              fill="#D4958A"
              fillOpacity="0.8"
            />

            {/* Smooth Rounded Pebbles along the Sea Floor */}
            <g fill="#122B5E">
              <ellipse cx="268" cy="154" rx="18" ry="8" />
              <ellipse cx="302" cy="158" rx="12" ry="6" fill="#0B1E42" />
              <ellipse cx="792" cy="156" rx="22" ry="9" />
              <ellipse cx="834" cy="158" rx="13" ry="6" fill="#0B1E42" />
              <ellipse cx="976" cy="154" rx="16" ry="7" />
              <ellipse cx="1142" cy="156" rx="20" ry="8" />
            </g>

            {/* Front Dark Sea Floor Blending Into Footer Background (#040E26) */}
            <path
              d="M0 170 V148 Q160 134 320 152 Q520 166 720 148 Q940 134 1140 152 Q1300 164 1440 146 V170 Z"
              fill="#040E26"
            />
          </svg>
        </div>
      )}

      <div
        className={`relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 ${
          showSeaFloor ? "pt-12" : "pt-16 border-t border-white/10"
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-2 lg:col-span-3 space-y-5">
            <Logo variant="light" size="lg" />
            <p className="text-slate-300 text-sm leading-relaxed max-w-sm">
              EducaBridge Academy is an international online language academy
              connecting learners of all ages to global opportunities through
              live, interactive classes and certified exam preparation.
            </p>
            <div className="pt-1">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] border border-white/10 px-3.5 py-1.5 text-xs font-medium text-slate-200">
                <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                Delhi, India &bull; Est. 2026
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-xs font-semibold text-sky-300/90 uppercase tracking-widest">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              {quickLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-block text-slate-300 hover:text-white hover:translate-x-0.5 transition-all"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Languages */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-xs font-semibold text-sky-300/90 uppercase tracking-widest">
              Languages
            </h4>
            <ul className="space-y-2.5 text-sm">
              {languageLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="inline-block text-slate-300 hover:text-white hover:translate-x-0.5 transition-all"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Policies */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-xs font-semibold text-sky-300/90 uppercase tracking-widest">
              Legal &amp; Policies
            </h4>
            <ul className="space-y-2.5 text-sm">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-block text-slate-300 hover:text-white hover:translate-x-0.5 transition-all"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Get In Touch Card */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-5 space-y-4">
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-sky-300/90 uppercase tracking-widest">
                  Get In Touch
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Have questions about upcoming batches or language proficiency
                  levels?
                </p>
              </div>

              <Link
                href="/contact"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#09265D] shadow-sm hover:bg-sky-50 transition-colors"
              >
                <span>Contact Admissions</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>

              <a
                href="mailto:contact@educabridgeacademy.com"
                className="flex items-center gap-2 text-xs text-slate-300 hover:text-white transition-colors pt-1"
              >
                <Mail className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span className="truncate">contact@educabridgeacademy.com</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} EducaBridge Academy. All rights
            reserved.
          </p>
          <p>CEFR-Aligned Curriculum &bull; Live Global Batches</p>
        </div>
      </div>
    </footer>
  );
}
