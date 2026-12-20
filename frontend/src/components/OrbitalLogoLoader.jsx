"use client";

import { useId } from "react";

const SIZE_MAP = {
  xs: 22,
  sm: 32,
  md: 42,
  lg: 68,
  xl: 96
};

export default function OrbitalLogoLoader({
  size = "md",
  speed = 1.8,
  active = true,
  showText = false,
  label = "",
  className = ""
}) {
  const uid = useId().replace(/:/g, "");
  const px = typeof size === "number" ? size : SIZE_MAP[size] || SIZE_MAP.md;
  const cGradId = `cp-c-grad-${uid}`;
  const bldgGradId = `cp-bldg-grad-${uid}`;
  const ringGradId = `cp-ring-grad-${uid}`;
  const glowId = `cp-glow-${uid}`;

  // Smooth elliptical horizontal orbit tilted slightly (-13deg) around the emblem center
  const backOrbitPath = "M 10,61 A 50,15 0 0,1 110,61";
  const frontOrbitPath = "M 110,61 A 50,15 0 0,1 10,61";
  const fullOrbitPath = "M 10,61 A 50,15 0 1,1 110,61 A 50,15 0 1,1 10,61";

  return (
    <span
      className={`orbital-logo ${active ? "is-animating" : ""} ${className}`}
      style={{ "--orbit-duration": `${speed}s` }}
      role={label ? "status" : undefined}
      aria-live={label ? "polite" : undefined}
      aria-label={label || "CivicPulse"}
    >
      <span
        className="orbital-stage"
        style={{ width: px, height: px }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 120" width="100%" height="100%" fill="none">
          <defs>
            <linearGradient id={cGradId} x1="20" y1="20" x2="88" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A7391E" />
              <stop offset="58%" stopColor="#C94B2B" />
              <stop offset="100%" stopColor="#FF7A59" />
            </linearGradient>

            <linearGradient id={bldgGradId} x1="60" y1="45" x2="60" y2="85" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1F2937" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#4B5563" stopOpacity="0.72" />
            </linearGradient>

            <linearGradient id={ringGradId} x1="10" y1="61" x2="110" y2="61" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF7A59" />
              <stop offset="50%" stopColor="#A7391E" />
              <stop offset="100%" stopColor="#FF7A59" />
            </linearGradient>

            <filter id={glowId} x="-30%" y="-80%" width="160%" height="260%">
              <feGaussianBlur stdDeviation="1.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 1. BACK HALF OF ORBITAL RING (passes behind stationary C emblem) */}
          <g transform="rotate(-13 60 60)">
            <path
              d={backOrbitPath}
              stroke="rgba(167, 57, 30, 0.22)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {active && (
              <path
                d={fullOrbitPath}
                pathLength="100"
                stroke={`url(#${ringGradId})`}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="24 76"
                filter={`url(#${glowId})`}
                className="orbital-arc orbital-arc-back"
              />
            )}
          </g>

          {/* 2. STATIONARY CENTRAL C EMBLEM */}
          <path
            d="M 86.5 34.5 A 35.5 35.5 0 1 0 86.5 85.5 L 77.5 76.2 A 23.2 23.2 0 1 1 77.5 43.8 Z"
            fill={`url(#${cGradId})`}
            className="orbital-emblem-c"
          />

          {/* 3. STATIONARY CITY SKYLINE */}
          <g fill={`url(#${bldgGradId})`} className="orbital-skyline">
            <polygon points="41,77 41,62 48,57 48,77" />
            <path d="M51 77V52h3v-4h1.6v4H59v25H51Z" />
            <rect x="61.5" y="60" width="5" height="17" rx="0.5" />
            <polygon points="69,77 69,55 77,60 77,77" />
          </g>

          {/* 4. STATIONARY LOCATION PIN */}
          <g>
            <path
              d="M66.5 36.5c-4.2 0-7.6 3.3-7.6 7.4 0 5.1 7.6 12.6 7.6 12.6s7.6-7.5 7.6-12.6c0-4.1-3.4-7.4-7.6-7.4Z"
              fill="#A7391E"
              className="orbital-pin-body"
            />
            <circle cx="66.5" cy="43.8" r="2.6" fill="#FFFFFF" className="orbital-pin-dot" />
          </g>

          {/* 5. FRONT HALF OF ORBITAL RING (passes in front of stationary C emblem) */}
          <g transform="rotate(-13 60 60)">
            <path
              d={frontOrbitPath}
              stroke="rgba(255, 122, 89, 0.45)"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {active && (
              <path
                d={fullOrbitPath}
                pathLength="100"
                stroke={`url(#${ringGradId})`}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="28 72"
                filter={`url(#${glowId})`}
                className="orbital-arc orbital-arc-front"
              />
            )}
          </g>
        </svg>
      </span>

      {showText && (
        <span className="cp-logo-wordmark orbital-wordmark">
          <strong>Civic</strong>Pulse
        </span>
      )}

      {label && <span className="orbital-label">{label}</span>}
    </span>
  );
}
