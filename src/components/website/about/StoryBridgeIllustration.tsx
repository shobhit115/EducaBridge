import React from "react";

export default function StoryBridgeIllustration() {
  return (
    <div className="relative w-full">
      {/* Subtle offset editorial frame matching EducaBridge palette */}
      <div
        aria-hidden="true"
        className="hidden sm:block absolute -inset-3 -rotate-2 rounded-[2rem] bg-[#EBF2FF] border border-blue-100"
      />

      <div className="relative rounded-3xl overflow-hidden shadow-xl shadow-[#09265D]/[0.08] border border-slate-200/80 bg-[linear-gradient(160deg,#F5F9FF_0%,#FFFFFF_52%,#EAF2FF_100%)] p-2 sm:p-3">
        <svg
          viewBox="0 0 520 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Animated illustration of a bridge connecting global languages — Bonjour, Hello, Hallo, and Hola — across cultures and opportunities"
          className="w-full h-auto block"
        >
          <style>{`
            @keyframes ebStoryFloat {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-7px); }
            }
            @keyframes ebStoryDash {
              from { stroke-dashoffset: 0; }
              to { stroke-dashoffset: -44; }
            }
            @keyframes ebStorySpin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
            @keyframes ebStoryPulse {
              0%, 100% { transform: scale(1); opacity: 0.55; }
              50% { transform: scale(1.8); opacity: 0; }
            }
            @keyframes ebStoryCloud {
              0%, 100% { transform: translateX(0px); }
              50% { transform: translateX(12px); }
            }
            @keyframes ebStoryWater {
              0%, 100% { transform: translateX(0px); }
              50% { transform: translateX(-10px); }
            }
            .eb-story-float {
              animation: ebStoryFloat var(--dur, 4.8s) ease-in-out var(--delay, 0s) infinite;
            }
            .eb-story-dash {
              animation: ebStoryDash 3.6s linear infinite;
            }
            .eb-story-spin {
              transform-origin: 260px 186px;
              animation: ebStorySpin 36s linear infinite;
            }
            .eb-story-pulse {
              transform-box: fill-box;
              transform-origin: center;
              animation: ebStoryPulse 2.8s ease-out var(--delay, 0s) infinite;
            }
            .eb-story-cloud {
              animation: ebStoryCloud var(--dur, 11s) ease-in-out var(--delay, 0s) infinite;
            }
            .eb-story-water {
              animation: ebStoryWater var(--dur, 6s) ease-in-out var(--delay, 0s) infinite;
            }
            @media (prefers-reduced-motion: reduce) {
              .eb-story-float,
              .eb-story-dash,
              .eb-story-spin,
              .eb-story-pulse,
              .eb-story-cloud,
              .eb-story-water {
                animation: none;
              }
            }
          `}</style>

          <defs>
            <linearGradient id="eb-story-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EFF5FF" />
              <stop offset="68%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E3EDFF" />
            </linearGradient>
            <linearGradient id="eb-story-bridge-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#09265D" />
              <stop offset="50%" stopColor="#2458CC" />
              <stop offset="100%" stopColor="#09265D" />
            </linearGradient>
            <linearGradient id="eb-story-arc-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2458CC" />
              <stop offset="50%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#E08B5E" />
            </linearGradient>
            <linearGradient id="eb-story-water-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2458CC" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#1953D1" stopOpacity="0.34" />
            </linearGradient>
            <linearGradient id="eb-story-globe-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#2458CC" stopOpacity="0.06" />
            </linearGradient>
            <filter id="eb-story-card-shadow" x="-20%" y="-25%" width="140%" height="165%">
              <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#09265D" floodOpacity="0.1" />
            </filter>
            <clipPath id="eb-story-frame-clip">
              <rect x="0" y="0" width="520" height="400" rx="18" />
            </clipPath>
          </defs>

          <g clipPath="url(#eb-story-frame-clip)">
            {/* Soft Sky Backdrop */}
            <rect width="520" height="400" fill="url(#eb-story-sky)" />

            {/* Subtle Orbital Rings & Globe behind the Bridge */}
            <g className="eb-story-spin">
              <circle
                cx="260"
                cy="186"
                r="138"
                stroke="#2458CC"
                strokeOpacity="0.12"
                strokeWidth="1.2"
                strokeDasharray="6 8"
              />
              <circle cx="260" cy="48" r="4" fill="#2458CC" fillOpacity="0.38" />
              <circle cx="398" cy="186" r="3.5" fill="#E08B5E" fillOpacity="0.6" />
              <circle cx="122" cy="186" r="3" fill="#60A5FA" fillOpacity="0.55" />
            </g>

            {/* Inner Stylized Globe */}
            <circle cx="260" cy="186" r="96" fill="url(#eb-story-globe-grad)" />
            <circle
              cx="260"
              cy="186"
              r="96"
              stroke="#2458CC"
              strokeOpacity="0.14"
              strokeWidth="1.2"
            />
            <ellipse
              cx="260"
              cy="186"
              rx="48"
              ry="96"
              stroke="#2458CC"
              strokeOpacity="0.12"
              strokeWidth="1.2"
            />
            <line
              x1="164"
              y1="186"
              x2="356"
              y2="186"
              stroke="#2458CC"
              strokeOpacity="0.12"
              strokeWidth="1.2"
            />
            <path
              d="M178 140 Q260 162 342 140"
              stroke="#2458CC"
              strokeOpacity="0.1"
              strokeWidth="1.2"
            />
            <path
              d="M178 232 Q260 210 342 232"
              stroke="#2458CC"
              strokeOpacity="0.1"
              strokeWidth="1.2"
            />

            {/* Soft Drifting Clouds */}
            <g className="eb-story-cloud" style={{ ["--dur" as string]: "10s", ["--delay" as string]: "0s" }}>
              <path
                d="M52 108 h56 a8 8 0 0 0 0-16 a12 12 0 0 0-21-8 a14 14 0 0 0-26 6 a9 9 0 0 0-9 18 Z"
                fill="#FFFFFF"
                fillOpacity="0.92"
              />
            </g>
            <g className="eb-story-cloud" style={{ ["--dur" as string]: "13s", ["--delay" as string]: "-4s" }}>
              <path
                d="M398 92 h62 a9 9 0 0 0 0-18 a13 13 0 0 0-23-8 a15 15 0 0 0-28 6 a10 10 0 0 0-11 20 Z"
                fill="#FFFFFF"
                fillOpacity="0.9"
              />
            </g>

            {/* Animated Signal Arc connecting the two Bridge Towers */}
            <path
              d="M142 212 Q260 72 378 212"
              stroke="url(#eb-story-arc-grad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="10 12"
              className="eb-story-dash"
            />

            {/* Subtle Water Band under the Bridge */}
            <path
              d="M0 304 Q130 294 260 304 T520 304 V400 H0 Z"
              fill="url(#eb-story-water-grad)"
            />
            <g className="eb-story-water" style={{ ["--dur" as string]: "6.5s" }}>
              <path
                d="M30 326 Q95 320 160 326 T290 326 T420 326 T550 326"
                stroke="#2458CC"
                strokeOpacity="0.22"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
            <g className="eb-story-water" style={{ ["--dur" as string]: "8s", ["--delay" as string]: "-2.5s" }}>
              <path
                d="M10 348 Q80 342 150 348 T290 348 T430 348 T560 348"
                stroke="#09265D"
                strokeOpacity="0.14"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>

            {/* Left & Right Land Banks */}
            <path d="M0 306 Q58 274 128 292 L128 320 H0 Z" fill="#DBE7FF" />
            <path d="M520 306 Q462 274 392 292 L392 320 H520 Z" fill="#DBE7FF" />

            {/* Stylized Suspension Bridge Arch & Suspenders */}
            <g stroke="#2458CC" strokeOpacity="0.35" strokeWidth="1.5">
              <line x1="176" y1="226" x2="176" y2="274" />
              <line x1="204" y1="248" x2="204" y2="274" />
              <line x1="232" y1="262" x2="232" y2="274" />
              <line x1="260" y1="266" x2="260" y2="274" />
              <line x1="288" y1="262" x2="288" y2="274" />
              <line x1="316" y1="248" x2="316" y2="274" />
              <line x1="344" y1="226" x2="344" y2="274" />
              {/* Approach suspenders */}
              <line x1="104" y1="252" x2="104" y2="274" />
              <line x1="122" y1="236" x2="122" y2="274" />
              <line x1="398" y1="236" x2="398" y2="274" />
              <line x1="416" y1="252" x2="416" y2="274" />
            </g>

            {/* Main Suspension Cables */}
            <path
              d="M64 274 Q108 256 142 204 Q260 326 378 204 Q412 256 456 274"
              stroke="url(#eb-story-bridge-grad)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Lower Arch Support */}
            <path
              d="M142 308 Q260 226 378 308"
              stroke="#09265D"
              strokeOpacity="0.16"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Bridge Towers & Piers */}
            <rect x="135" y="198" width="14" height="114" rx="4" fill="#09265D" />
            <rect x="371" y="198" width="14" height="114" rx="4" fill="#09265D" />

            {/* Bridge Deck */}
            <rect x="50" y="271" width="420" height="9" rx="4.5" fill="url(#eb-story-bridge-grad)" />
            <rect x="64" y="279" width="392" height="3" rx="1.5" fill="#60A5FA" fillOpacity="0.45" />

            {/* Pulsing Connection Beacons on Tower Tops */}
            <g transform="translate(142 198)">
              <circle
                r="7"
                fill="#2458CC"
                className="eb-story-pulse"
                style={{ ["--delay" as string]: "0s" }}
              />
              <circle r="4.5" fill="#E08B5E" stroke="#FFFFFF" strokeWidth="2" />
            </g>
            <g transform="translate(378 198)">
              <circle
                r="7"
                fill="#2458CC"
                className="eb-story-pulse"
                style={{ ["--delay" as string]: "-1.4s" }}
              />
              <circle r="4.5" fill="#E08B5E" stroke="#FFFFFF" strokeWidth="2" />
            </g>

            {/* Floating Language Greeting Pills (outer group holds position, inner floats smoothly) */}
            {/* Bonjour — Top Left */}
            <g transform="translate(68 136)">
              <g className="eb-story-float" style={{ ["--dur" as string]: "4.6s", ["--delay" as string]: "0s" }}>
                <rect
                  width="96"
                  height="38"
                  rx="19"
                  fill="#FFFFFF"
                  stroke="#DCE8FF"
                  strokeWidth="1.5"
                  filter="url(#eb-story-card-shadow)"
                />
                <circle cx="20" cy="19" r="5" fill="#2458CC" />
                <text
                  x="33"
                  y="24"
                  fill="#09265D"
                  fontSize="13.5"
                  fontWeight="800"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  Bonjour
                </text>
              </g>
            </g>

            {/* Hello — Top Center */}
            <g transform="translate(216 58)">
              <g className="eb-story-float" style={{ ["--dur" as string]: "5.2s", ["--delay" as string]: "-1.6s" }}>
                <rect
                  width="88"
                  height="38"
                  rx="19"
                  fill="#09265D"
                  filter="url(#eb-story-card-shadow)"
                />
                <circle cx="22" cy="19" r="4.5" fill="#93C5FD" />
                <text
                  x="35"
                  y="24"
                  fill="#FFFFFF"
                  fontSize="13.5"
                  fontWeight="800"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  Hello
                </text>
              </g>
            </g>

            {/* Hallo — Top Right */}
            <g transform="translate(362 128)">
              <g className="eb-story-float" style={{ ["--dur" as string]: "4.9s", ["--delay" as string]: "-2.8s" }}>
                <rect
                  width="88"
                  height="38"
                  rx="19"
                  fill="#FFFFFF"
                  stroke="#F3DFC1"
                  strokeWidth="1.5"
                  filter="url(#eb-story-card-shadow)"
                />
                <circle cx="21" cy="19" r="5" fill="#B45309" />
                <text
                  x="34"
                  y="24"
                  fill="#09265D"
                  fontSize="13.5"
                  fontWeight="800"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  Hallo
                </text>
              </g>
            </g>

            {/* Hola — Center Above Arch */}
            <g transform="translate(220 156)">
              <g className="eb-story-float" style={{ ["--dur" as string]: "4.4s", ["--delay" as string]: "-0.8s" }}>
                <rect
                  width="80"
                  height="36"
                  rx="18"
                  fill="#FFFFFF"
                  stroke="#F7CDD0"
                  strokeWidth="1.5"
                  filter="url(#eb-story-card-shadow)"
                />
                <circle cx="20" cy="18" r="4.5" fill="#BE123C" />
                <text
                  x="32"
                  y="23"
                  fill="#09265D"
                  fontSize="13.5"
                  fontWeight="800"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  Hola
                </text>
              </g>
            </g>

            {/* Subtle Bottom Caption Strip Inside the Water */}
            <text
              x="260"
              y="376"
              textAnchor="middle"
              fill="#09265D"
              fillOpacity="0.58"
              fontSize="11.5"
              fontWeight="700"
              letterSpacing="2"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              LEARN &bull; PRACTICE &bull; GROW
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
