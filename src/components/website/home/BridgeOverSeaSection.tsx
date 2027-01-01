import React from "react";

const SUSPENDER_XS = [
  155, 195, 235, 275, 315, 355, 395,
  475, 520, 565, 610, 655, 700, 740, 785, 830, 875, 920, 965,
  1045, 1085, 1125, 1165, 1205, 1245, 1285,
];

function quadBezierY(t: number, p0: number, p1: number, p2: number): number {
  const mt = 1 - t;
  return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
}

function cableY(x: number): number {
  // Left approach span: M110 242 Q267.5 198 425 110
  if (x < 425) {
    const t = (x - 110) / (425 - 110);
    return Math.round(quadBezierY(t, 242, 198, 110) * 10) / 10;
  }
  // Center main span: Q720 342 1015 110
  if (x <= 1015) {
    const t = (x - 425) / (1015 - 425);
    return Math.round(quadBezierY(t, 110, 342, 110) * 10) / 10;
  }
  // Right approach span: Q1172.5 198 1330 242
  const t = (x - 1015) / (1330 - 1015);
  return Math.round(quadBezierY(t, 110, 198, 242) * 10) / 10;
}

const DECK_LIGHTS = [180, 280, 380, 520, 620, 720, 820, 920, 1060, 1160, 1260];

interface BridgeOverSeaSectionProps {
  /** Adds a short ocean gradient band under the waves when followed directly by the sea-floor footer. */
  blendToDeep?: boolean;
}

export default function BridgeOverSeaSection({
  blendToDeep = false,
}: BridgeOverSeaSectionProps) {
  return (
    <section
      aria-label="Scenic bridge over the ocean transitioning into the underwater section"
      className="relative w-full bg-white leading-none select-none overflow-x-clip"
    >
      <div className="relative w-full bg-[linear-gradient(180deg,#FFFFFF_0%,#F4F8FF_16%,#E4EEFF_42%,#CFE2FF_68%,#FCE7CF_86%,#1953D1_100%)]">
      {/* Seamless top white feather so sky & upper clouds always melt cleanly into white sections */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 z-10 h-10 sm:h-14 bg-[linear-gradient(180deg,#FFFFFF_0%,rgba(255,255,255,0)_100%)]"
      />
      {/* Panoramic Sun, Clouds, Sailboat & Suspension Bridge */}
      <svg
        viewBox="0 0 1440 340"
        preserveAspectRatio="xMidYMax slice"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-0 w-full h-[220px] sm:h-[290px] lg:h-[340px] xl:h-[380px] 2xl:h-[440px] block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="eb-bridge-tower" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#09265D" />
            <stop offset="55%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#0C2E70" />
          </linearGradient>

          <linearGradient id="eb-sea-horizon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="50%" stopColor="#2458CC" />
            <stop offset="100%" stopColor="#1953D1" />
          </linearGradient>
        </defs>

        {/* Clean Flat Low Sun */}
        <circle cx="720" cy="212" r="46" fill="#FDE7C4" />

        {/* Soft Drifting Clouds */}
        <g
          className="eb-cloud"
          style={{ ["--dur" as string]: "22s", ["--delay" as string]: "0s" }}
        >
          <path
            d="M170 92 h88 a12 12 0 0 0 0-24 a18 18 0 0 0-32-12 a22 22 0 0 0-40 8 a14 14 0 0 0-16 28 Z"
            fill="#FFFFFF"
            fillOpacity="0.88"
          />
        </g>
        <g
          className="eb-cloud"
          style={{ ["--dur" as string]: "28s", ["--delay" as string]: "-9s" }}
        >
          <path
            d="M1070 84 h104 a13 13 0 0 0 0-26 a20 20 0 0 0-36-13 a24 24 0 0 0-44 10 a15 15 0 0 0-24 29 Z"
            fill="#FFFFFF"
            fillOpacity="0.82"
          />
        </g>
        <g
          className="eb-cloud"
          style={{ ["--dur" as string]: "24s", ["--delay" as string]: "-4s" }}
        >
          <path
            d="M520 68 h62 a9 9 0 0 0 0-18 a14 14 0 0 0-26-8 a16 16 0 0 0-30 6 a10 10 0 0 0-6 20 Z"
            fill="#FFFFFF"
            fillOpacity="0.75"
          />
        </g>

        {/* Distant Coastal Islands / Headlands */}
        <path
          d="M0 282 L0 208 Q95 182 185 224 Q255 252 315 282 Z"
          fill="#93B4E5"
          fillOpacity="0.45"
        />
        <path
          d="M1440 282 L1440 200 Q1340 174 1255 218 Q1190 250 1130 282 Z"
          fill="#93B4E5"
          fillOpacity="0.45"
        />
        <path
          d="M0 286 L0 232 Q72 214 148 248 Q195 270 230 286 Z"
          fill="#638BD0"
          fillOpacity="0.55"
        />
        <path
          d="M1440 286 L1440 228 Q1370 208 1295 246 Q1245 270 1210 286 Z"
          fill="#638BD0"
          fillOpacity="0.55"
        />

        {/* Distant Sea Horizon */}
        <rect x="0" y="274" width="1440" height="68" fill="url(#eb-sea-horizon)" />

        {/* Subtle Sun Reflection Shimmer */}
        <g fill="#FDE7C4" fillOpacity="0.4">
          <rect x="655" y="280" width="130" height="3" rx="1.5" />
          <rect x="676" y="288" width="88" height="2.5" rx="1.25" fillOpacity="0.32" />
          <rect x="640" y="296" width="160" height="2.5" rx="1.25" fillOpacity="0.22" />
        </g>

        {/* Bobbing Sailboat on the Water (outer group holds position so CSS bob animation doesn't override translate) */}
        <g transform="translate(835 250)">
          <g className="eb-boat">
            <line x1="16" y1="0" x2="16" y2="30" stroke="#09265D" strokeWidth="2" />
            <path d="M16 3 L34 26 L16 26 Z" fill="#FFFFFF" />
            <path d="M14 9 L4 26 L14 26 Z" fill="#DCE8FF" />
            <path d="M0 29 H36 L30 36 H6 Z" fill="#09265D" />
          </g>
        </g>

        {/* Bridge Foundation Piers */}
        <rect x="404" y="242" width="42" height="72" rx="4" fill="#081E4C" />
        <rect x="994" y="242" width="42" height="72" rx="4" fill="#081E4C" />

        {/* Exact Suspension Bridge Vertical Suspender Cables */}
        <g stroke="#1E40AF" strokeOpacity="0.55" strokeWidth="1.4">
          {SUSPENDER_XS.map((x) => (
            <line key={x} x1={x} y1={cableY(x)} x2={x} y2="240" />
          ))}
        </g>

        {/* Main Suspension Cables (matches cableY exactly) */}
        <path
          d="M110 242 Q267.5 198 425 110 Q720 342 1015 110 Q1172.5 198 1330 242"
          stroke="#09265D"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M110 242 Q267.5 198 425 110 Q720 342 1015 110 Q1172.5 198 1330 242"
          stroke="#60A5FA"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          fill="none"
        />

        {/* Bridge Left Tower */}
        <g>
          <rect x="410" y="102" width="10" height="144" rx="2" fill="url(#eb-bridge-tower)" />
          <rect x="430" y="102" width="10" height="144" rx="2" fill="url(#eb-bridge-tower)" />
          <path d="M418 118 H432" stroke="#09265D" strokeWidth="5" />
          <path d="M418 148 H432" stroke="#09265D" strokeWidth="5" />
          <path d="M418 184 H432" stroke="#09265D" strokeWidth="5" />
          <path d="M418 220 H432" stroke="#09265D" strokeWidth="5" />
          <circle cx="415" cy="99" r="3.5" fill="#F0CD8E" />
          <circle cx="435" cy="99" r="3.5" fill="#F0CD8E" />
        </g>

        {/* Bridge Right Tower */}
        <g>
          <rect x="1000" y="102" width="10" height="144" rx="2" fill="url(#eb-bridge-tower)" />
          <rect x="1020" y="102" width="10" height="144" rx="2" fill="url(#eb-bridge-tower)" />
          <path d="M1008 118 H1022" stroke="#09265D" strokeWidth="5" />
          <path d="M1008 148 H1022" stroke="#09265D" strokeWidth="5" />
          <path d="M1008 184 H1022" stroke="#09265D" strokeWidth="5" />
          <path d="M1008 220 H1022" stroke="#09265D" strokeWidth="5" />
          <circle cx="1005" cy="99" r="3.5" fill="#F0CD8E" />
          <circle cx="1025" cy="99" r="3.5" fill="#F0CD8E" />
        </g>

        {/* Bridge Deck & Steel Truss */}
        <rect x="0" y="238" width="1440" height="10" fill="#09265D" />
        <rect x="0" y="248" width="1440" height="4" fill="#1E40AF" />
        <rect x="0" y="236" width="1440" height="2.5" fill="#3B82F6" fillOpacity="0.6" />

        {/* Minimal Bridge Lamps */}
        {DECK_LIGHTS.map((x) => (
          <g key={x}>
            <line x1={x} y1="236" x2={x} y2="225" stroke="#09265D" strokeWidth="1.5" />
            <circle cx={x} cy="224" r="2.2" fill="#FDE68A" />
          </g>
        ))}

        {/* Anchors on Left & Right Shores */}
        <rect x="86" y="232" width="32" height="28" rx="3" fill="#09265D" />
        <rect x="1322" y="232" width="32" height="28" rx="3" fill="#09265D" />
      </svg>

      {/* Full-width Animated Ocean Surface Waves seamlessly joining #1953D1 underwater container */}
      <div
        aria-hidden="true"
        className="absolute -bottom-px inset-x-0 z-10 w-full overflow-hidden leading-none pointer-events-none"
      >
        <svg
          className="w-full h-12 sm:h-16 lg:h-20 block min-w-[700px]"
          viewBox="0 24 150 28"
          preserveAspectRatio="none"
          shapeRendering="auto"
        >
          <defs>
            <path
              id="eb-bridge-gentle-wave"
              d="M-160 44c30 0 58-18 88-18s 58 18 88 18 58-18 88-18 58 18 88 18 v44h-352z"
            />
          </defs>
          <g>
            <use
              href="#eb-bridge-gentle-wave"
              x="48"
              y="0"
              fill="rgba(25, 83, 209, 0.3)"
              className="wave-layer-1"
            />
            <use
              href="#eb-bridge-gentle-wave"
              x="48"
              y="3"
              fill="rgba(25, 83, 209, 0.55)"
              className="wave-layer-2"
            />
            <use
              href="#eb-bridge-gentle-wave"
              x="48"
              y="5"
              fill="rgba(25, 83, 209, 0.8)"
              className="wave-layer-3"
            />
            <use
              href="#eb-bridge-gentle-wave"
              x="48"
              y="7"
              fill="#1953D1"
              className="wave-layer-4"
            />
          </g>
        </svg>
      </div>
      </div>

      {blendToDeep && (
        <div
          aria-hidden="true"
          className="relative z-10 -mt-px -mb-px h-28 sm:h-36 lg:h-44 bg-[linear-gradient(180deg,#1953D1_0%,#1445B5_24%,#0F348C_50%,#0A2362_76%,#071842_100%)]"
        />
      )}
    </section>
  );
}
