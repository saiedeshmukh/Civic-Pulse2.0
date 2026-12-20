"use client";

import { useEffect, useRef, useState } from "react";
import { m, useInView, useReducedMotion } from "framer-motion";
import { CheckCircle2, MapPin, ShieldCheck, Activity } from "lucide-react";

const FLOAT_EASE = "easeInOut";

export function AnimatedCounter({ value, suffix = "", duration = 900, fallback = "—" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(0);

  const hasValue = typeof value === "number" && Number.isFinite(value);

  useEffect(() => {
    if (!hasValue || !inView) return;
    if (reduced) {
      const frame = requestAnimationFrame(() => setDisplay(value));
      return () => cancelAnimationFrame(frame);
    }
    let rafId;
    const start = performance.now();
    const tick = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, hasValue, inView, reduced, duration]);

  return (
    <span ref={ref}>
      {hasValue ? `${display.toLocaleString()}${suffix}` : fallback}
    </span>
  );
}

/**
 * Architectural municipal buildings skyline for the homepage hero.
 * Uses CSS classes (.gz-sky-*) so light (daylight paper) and dark (graphite dusk)
 * palettes are each independently art-directed with zero floating SaaS chips.
 */
export function CivicSkylineArt() {
  return (
    <figure className="gz-skyline-card">
      <svg
        viewBox="0 0 560 320"
        fill="none"
        className="gz-skyline-svg"
        role="img"
        aria-label="Illustration of municipal buildings, town hall dome, streetlights, trees, and civic road network"
      >
        {/* Sky backdrop */}
        <rect x="0" y="0" width="560" height="320" className="gz-sky-bg" />

        {/* Subtle horizon bands */}
        <rect x="0" y="186" width="560" height="80" className="gz-sky-band" />
        <circle cx="446" cy="72" r="26" className="gz-sky-celestial" />
        {/* Soft flat clouds */}
        <g className="gz-sky-cloud">
          <path d="M84 74c0-10 8-18 18-18 8 0 15 5 17 12 3-1 6-1 9 0 9 2 15 10 15 18H84V74Z" />
          <path d="M312 64c0-7 6-13 13-13 6 0 11 4 12 9 2-1 5-1 7 0 6 2 10 7 10 13h-42V64Z" />
        </g>

        {/* Distant background city blocks */}
        <g className="gz-sky-far">
          <rect x="18" y="150" width="52" height="118" rx="2" />
          <rect x="78" y="120" width="44" height="148" rx="2" />
          <rect x="130" y="142" width="48" height="126" rx="2" />
          <rect x="374" y="126" width="50" height="142" rx="2" />
          <rect x="432" y="152" width="42" height="116" rx="2" />
          <rect x="482" y="138" width="58" height="130" rx="2" />
        </g>

        {/* Left mid-rise office building */}
        <g>
          <rect x="44" y="156" width="84" height="112" rx="2" className="gz-sky-bldg-a" />
          <rect x="40" y="152" width="92" height="6" rx="1" className="gz-sky-roof" />
          <g className="gz-sky-win">
            <rect x="58" y="170" width="12" height="14" rx="1" />
            <rect x="80" y="170" width="12" height="14" rx="1" />
            <rect x="102" y="170" width="12" height="14" rx="1" />
            <rect x="58" y="196" width="12" height="14" rx="1" className="gz-sky-win-lit" />
            <rect x="80" y="196" width="12" height="14" rx="1" />
            <rect x="102" y="196" width="12" height="14" rx="1" />
            <rect x="58" y="222" width="12" height="14" rx="1" />
            <rect x="80" y="222" width="12" height="14" rx="1" className="gz-sky-win-lit" />
            <rect x="102" y="222" width="12" height="14" rx="1" />
          </g>
          <rect x="78" y="246" width="16" height="22" className="gz-sky-door" />
        </g>

        {/* Left-center civic brick building */}
        <g>
          <rect x="136" y="178" width="58" height="90" rx="2" className="gz-sky-bldg-c" />
          <rect x="132" y="174" width="66" height="5" rx="1" className="gz-sky-roof" />
          <g className="gz-sky-win">
            <rect x="148" y="190" width="10" height="12" rx="1" className="gz-sky-win-lit" />
            <rect x="172" y="190" width="10" height="12" rx="1" />
            <rect x="148" y="214" width="10" height="12" rx="1" />
            <rect x="172" y="214" width="10" height="12" rx="1" className="gz-sky-win-lit" />
          </g>
        </g>

        {/* Central Municipal Town Hall with Dome & Columns */}
        <g>
          {/* Dome spire & finial */}
          <line x1="280" y1="68" x2="280" y2="90" strokeWidth="2.5" className="gz-sky-stroke" />
          <circle cx="280" cy="66" r="3.5" className="gz-sky-accent" />
          {/* Dome shell */}
          <path d="M236 136C236 108 256 88 280 88C304 88 324 108 324 136H236Z" className="gz-sky-dome" />
          <path d="M262 136C262 114 270 96 280 90C290 96 298 114 298 136" strokeWidth="1.2" className="gz-sky-dome-rib" fill="none" />
          <rect x="228" y="136" width="104" height="8" rx="1" className="gz-sky-trim" />
          {/* Clock tower / drum */}
          <rect x="252" y="144" width="56" height="24" className="gz-sky-bldg-hall" />
          <circle cx="280" cy="156" r="7.5" className="gz-sky-clock" />
          <path d="M280 156V151.5M280 156L283.5 158" strokeWidth="1.4" strokeLinecap="round" className="gz-sky-clock-hand" />
          {/* Pediment & Hall Body */}
          <polygon points="204,178 280,158 356,178" className="gz-sky-roof" />
          <rect x="206" y="178" width="148" height="90" className="gz-sky-bldg-hall" />
          <rect x="200" y="176" width="160" height="5" rx="1" className="gz-sky-trim" />
          {/* Columns */}
          <g className="gz-sky-col">
            <rect x="220" y="186" width="8" height="72" />
            <rect x="242" y="186" width="8" height="72" />
            <rect x="310" y="186" width="8" height="72" />
            <rect x="332" y="186" width="8" height="72" />
          </g>
          {/* Central arched entrance */}
          <path d="M262 268V224C262 214 270 206 280 206C290 206 298 214 298 224V268H262Z" className="gz-sky-door" />
          {/* Hall upper windows */}
          <rect x="266" y="188" width="10" height="12" rx="1" className="gz-sky-win-lit" />
          <rect x="284" y="188" width="10" height="12" rx="1" className="gz-sky-win-lit" />
          {/* Grand steps */}
          <rect x="202" y="258" width="156" height="5" className="gz-sky-trim" />
          <rect x="194" y="263" width="172" height="5" className="gz-sky-roof" />
        </g>

        {/* Right glass civic tower */}
        <g>
          <rect x="372" y="108" width="70" height="160" rx="2" className="gz-sky-bldg-b" />
          <rect x="380" y="96" width="54" height="12" rx="1" className="gz-sky-roof" />
          <g className="gz-sky-win">
            <rect x="384" y="122" width="18" height="10" rx="1" />
            <rect x="412" y="122" width="18" height="10" rx="1" className="gz-sky-win-lit" />
            <rect x="384" y="142" width="18" height="10" rx="1" className="gz-sky-win-lit" />
            <rect x="412" y="142" width="18" height="10" rx="1" />
            <rect x="384" y="162" width="18" height="10" rx="1" />
            <rect x="412" y="162" width="18" height="10" rx="1" />
            <rect x="384" y="182" width="18" height="10" rx="1" className="gz-sky-win-lit" />
            <rect x="412" y="182" width="18" height="10" rx="1" className="gz-sky-win-lit" />
            <rect x="384" y="202" width="18" height="10" rx="1" />
            <rect x="412" y="202" width="18" height="10" rx="1" />
            <rect x="384" y="222" width="18" height="10" rx="1" className="gz-sky-win-lit" />
            <rect x="412" y="222" width="18" height="10" rx="1" />
          </g>
        </g>

        {/* Far-right service building */}
        <g>
          <rect x="454" y="170" width="76" height="98" rx="2" className="gz-sky-bldg-a" />
          <rect x="450" y="166" width="84" height="5" rx="1" className="gz-sky-roof" />
          <g className="gz-sky-win">
            <rect x="466" y="182" width="12" height="14" rx="1" />
            <rect x="488" y="182" width="12" height="14" rx="1" className="gz-sky-win-lit" />
            <rect x="510" y="182" width="10" height="14" rx="1" />
            <rect x="466" y="208" width="12" height="14" rx="1" className="gz-sky-win-lit" />
            <rect x="488" y="208" width="12" height="14" rx="1" />
            <rect x="510" y="208" width="10" height="14" rx="1" />
          </g>
          <rect x="482" y="242" width="20" height="26" className="gz-sky-door" />
        </g>

        {/* Street trees */}
        <g>
          <rect x="26" y="246" width="4" height="22" className="gz-sky-trunk" />
          <circle cx="28" cy="236" r="14" className="gz-sky-tree-a" />
          <rect x="176" y="248" width="4" height="20" className="gz-sky-trunk" />
          <circle cx="178" cy="240" r="12" className="gz-sky-tree-b" />
          <rect x="444" y="246" width="4" height="22" className="gz-sky-trunk" />
          <circle cx="446" cy="236" r="14" className="gz-sky-tree-a" />
          <rect x="536" y="250" width="4" height="18" className="gz-sky-trunk" />
          <circle cx="538" cy="242" r="11" className="gz-sky-tree-b" />
        </g>

        {/* Streetlights */}
        <g>
          <path d="M126 268V204C126 198 130 194 136 194H142" strokeWidth="2.5" strokeLinecap="round" className="gz-sky-pole" fill="none" />
          <circle cx="142" cy="197" r="3.5" className="gz-sky-lamp" />
          <path d="M366 268V204C366 198 370 194 376 194H382" strokeWidth="2.5" strokeLinecap="round" className="gz-sky-pole" fill="none" />
          <circle cx="382" cy="197" r="3.5" className="gz-sky-lamp" />
        </g>

        {/* Location pin marking reported ward */}
        <g transform="translate(263, 22)">
          <path
            d="M17 2C9.8 2 4 7.8 4 15c0 9.6 13 21.5 13 21.5S30 24.6 30 15C30 7.8 24.2 2 17 2Z"
            className="gz-sky-accent"
          />
          <circle cx="17" cy="14.5" r="4.8" className="gz-sky-pin-dot" />
        </g>

        {/* Paved avenue / road */}
        <rect x="0" y="268" width="560" height="8" className="gz-sky-sidewalk" />
        <rect x="0" y="276" width="560" height="44" className="gz-sky-road" />
        <line x1="0" y1="298" x2="560" y2="298" strokeWidth="2.5" strokeDasharray="18 16" className="gz-sky-dash" />
      </svg>
      <figcaption className="gz-skyline-caption">
        <span>Municipal service network</span>
        <span>Town hall, public utilities &amp; ward roads</span>
      </figcaption>
    </figure>
  );
}

/**
 * Hero layered civic city illustration echoing the bold framed visual
 * from the editorial reference layout. Uses CSS vars so both themes adapt cleanly.
 */
export function HeroCivicGraphic() {
  const reduced = useReducedMotion();

  return (
    <div className="lp-hero-art" aria-hidden="true">
      {/* Backing rounded architectural panel */}
      <m.div
        className="lp-hero-backdrop-shape"
        initial={reduced ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Corner curved accent block (signature reference motif) */}
      <m.div
        className="lp-hero-corner-shape"
        animate={reduced ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: FLOAT_EASE }}
      />

      {/* Main illustrated civic skyline card */}
      <m.div
        className="lp-hero-scene"
        initial={reduced ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      >
        <svg viewBox="0 0 420 340" fill="none" className="lp-hero-svg">
          <defs>
            <linearGradient id="lpSkyGlow" x1="210" y1="0" x2="210" y2="340" gradientUnits="userSpaceOnUse">
              <stop offset="0%" className="lp-svg-stop-sky-top" />
              <stop offset="100%" className="lp-svg-stop-sky-bot" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="420" height="340" rx="22" fill="url(#lpSkyGlow)" />

          {/* Subtle orbital signal rings */}
          <circle cx="210" cy="148" r="118" className="lp-svg-ring" strokeWidth="1.2" strokeDasharray="5 7" />
          <circle cx="210" cy="148" r="82" className="lp-svg-ring-strong" strokeWidth="1.2" />

          {/* Soft sun/moon horizon disc */}
          <circle cx="298" cy="84" r="32" className="lp-svg-disc" />

          {/* Background skyline silhouette */}
          <g className="lp-svg-city-far">
            <rect x="28" y="168" width="44" height="122" rx="4" />
            <rect x="82" y="136" width="52" height="154" rx="4" />
            <rect x="148" y="152" width="40" height="138" rx="4" />
            <rect x="242" y="128" width="54" height="162" rx="4" />
            <rect x="308" y="156" width="48" height="134" rx="4" />
            <rect x="364" y="180" width="34" height="110" rx="4" />
          </g>

          {/* Midground civic towers */}
          <g className="lp-svg-city-mid">
            <path d="M56 290V178L88 156L120 178V290H56Z" />
            <rect x="134" y="114" width="66" height="176" rx="6" />
            <path d="M214 290V146H238V130H244V146H272V290H214Z" />
            <rect x="286" y="162" width="76" height="128" rx="6" />
          </g>

          {/* Lit building windows */}
          <g className="lp-svg-window">
            <rect x="149" y="132" width="12" height="16" rx="2" />
            <rect x="173" y="132" width="12" height="16" rx="2" />
            <rect x="149" y="162" width="12" height="16" rx="2" />
            <rect x="173" y="162" width="12" height="16" rx="2" />
            <rect x="149" y="192" width="12" height="16" rx="2" />
            <rect x="173" y="192" width="12" height="16" rx="2" />
            <rect x="302" y="180" width="16" height="12" rx="2" />
            <rect x="330" y="180" width="16" height="12" rx="2" />
            <rect x="302" y="204" width="16" height="12" rx="2" />
            <rect x="330" y="204" width="16" height="12" rx="2" />
            <rect x="74" y="192" width="12" height="14" rx="2" />
            <rect x="94" y="192" width="12" height="14" rx="2" />
            <rect x="228" y="166" width="10" height="14" rx="2" />
            <rect x="248" y="166" width="10" height="14" rx="2" />
          </g>

          {/* Streetlight lamp */}
          <g>
            <path d="M126 290V212C126 205 132 200 138 200H146" className="lp-svg-lamp-pole" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="146" cy="204" r="14" className="lp-svg-lamp-glow" />
            <circle cx="146" cy="202" r="4" className="lp-svg-lamp-bulb" />
          </g>

          {/* Road & civic pathway base */}
          <rect x="0" y="286" width="420" height="54" className="lp-svg-ground" />
          <path d="M0 310H420" className="lp-svg-road-line" strokeWidth="2.5" strokeDasharray="16 14" />

          {/* Civic trees */}
          <g>
            <rect x="34" y="266" width="4" height="22" rx="2" className="lp-svg-trunk" />
            <circle cx="36" cy="258" r="15" className="lp-svg-tree" />
            <rect x="380" y="268" width="4" height="20" rx="2" className="lp-svg-trunk" />
            <circle cx="382" cy="260" r="13" className="lp-svg-tree" />
          </g>

          {/* Connected location pins arc */}
          <path
            d="M108 134 Q188 76 266 112 T346 138"
            className="lp-svg-arc"
            strokeWidth="2.2"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />

          {/* Pulsing hero location pin */}
          <g transform="translate(188, 62)">
            <m.circle
              cx="22"
              cy="22"
              r="22"
              className="lp-svg-pin-pulse"
              animate={reduced ? undefined : { scale: [0.9, 1.45, 0.9], opacity: [0.55, 0.08, 0.55] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: FLOAT_EASE }}
              style={{ transformOrigin: "22px 22px" }}
            />
            <path
              d="M22 4C13.7 4 7 10.6 7 18.7 7 28.8 22 43 22 43s15-14.2 15-24.3C37 10.6 30.3 4 22 4Z"
              className="lp-svg-pin-main"
            />
            <circle cx="22" cy="18.5" r="5.5" className="lp-svg-pin-center" />
          </g>

          {/* Secondary small map markers */}
          <circle cx="108" cy="134" r="6" className="lp-svg-marker-dot" />
          <circle cx="346" cy="138" r="6" className="lp-svg-marker-dot-alt" />
        </svg>
      </m.div>

      {/* Floating UI status chips */}
      <m.div
        className="lp-float-chip lp-float-chip-top"
        initial={reduced ? false : { opacity: 0, x: -18 }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0, y: [0, -7, 0] }}
        transition={
          reduced
            ? { duration: 0.3 }
            : {
                opacity: { duration: 0.55, delay: 0.4 },
                x: { duration: 0.55, delay: 0.4 },
                y: { duration: 4.6, repeat: Infinity, ease: FLOAT_EASE }
              }
        }
      >
        <span className="lp-chip-icon lp-chip-icon-success">
          <CheckCircle2 size={15} />
        </span>
        <div>
          <strong>Issue Resolved</strong>
          <span>Unique tracking verified</span>
        </div>
      </m.div>

      <m.div
        className="lp-float-chip lp-float-chip-bottom"
        initial={reduced ? false : { opacity: 0, x: 18 }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0, y: [0, 7, 0] }}
        transition={
          reduced
            ? { duration: 0.3 }
            : {
                opacity: { duration: 0.55, delay: 0.55 },
                x: { duration: 0.55, delay: 0.55 },
                y: { duration: 5.2, repeat: Infinity, ease: FLOAT_EASE }
              }
        }
      >
        <span className="lp-chip-icon lp-chip-icon-accent">
          <MapPin size={15} />
        </span>
        <div>
          <strong>Real-Time Routing</strong>
          <span>Department assigned</span>
        </div>
      </m.div>
    </div>
  );
}

/**
 * 4 bespoke minimal category illustrations for the editorial 4-column card showcase.
 */
export function ServiceIllustration({ variant }) {
  if (variant === "roads") {
    return (
      <svg viewBox="0 0 240 164" fill="none" className="lp-svc-svg" aria-hidden="true">
        <defs>
          <linearGradient id="cp-road-sky" x1="120" y1="0" x2="120" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2A1D54" />
            <stop offset="100%" stopColor="#46337A" />
          </linearGradient>
          <linearGradient id="cp-asphalt" x1="120" y1="62" x2="120" y2="164" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4E5566" />
            <stop offset="100%" stopColor="#2B303C" />
          </linearGradient>
        </defs>

        {/* Distant rolling hills & warm horizon */}
        <path d="M18 118 Q62 78 120 96 Q178 72 222 118 Z" fill="#2D6A4F" opacity="0.55" />
        <path d="M22 126 Q72 96 124 106 Q176 94 218 126 Z" fill="#40916C" opacity="0.65" />

        {/* Ground plane & sidewalk */}
        <rect x="20" y="114" width="200" height="40" rx="8" fill="#525B6C" opacity="0.32" />

        {/* Perspective road */}
        <path d="M46 154 L96 62 H144 L194 154 Z" fill="url(#cp-asphalt)" stroke="#1E222B" strokeWidth="2" strokeLinejoin="round" />
        {/* Road curb highlights */}
        <path d="M46 154 L96 62" stroke="#D1D5DB" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        <path d="M194 154 L144 62" stroke="#D1D5DB" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        {/* Painted yellow center dashes */}
        <path d="M120 72 V146" stroke="#FBBF24" strokeWidth="4" strokeDasharray="10 10" strokeLinecap="round" />

        {/* Small blue storm drain & puddle on left edge */}
        <ellipse cx="74" cy="134" rx="16" ry="5" fill="#38BDF8" opacity="0.55" />
        <rect x="64" y="131" width="14" height="5" rx="1" fill="#1E293B" />
        <path d="M67 131V136M71 131V136M75 131V136" stroke="#64748B" strokeWidth="1" />

        {/* Left leafy roadside tree */}
        <rect x="44" y="96" width="5" height="24" rx="2" fill="#7C4A2D" />
        <circle cx="46.5" cy="86" r="14" fill="#52B788" />
        <circle cx="38" cy="91" r="9" fill="#40916C" />
        <circle cx="54" cy="90" r="8" fill="#74C69D" />

        {/* Right safety cone with grounded shadow */}
        <ellipse cx="168" cy="128" rx="18" ry="4.5" fill="#000" opacity="0.28" />
        <rect x="152" y="122" width="32" height="6" rx="2.5" fill="#EA580C" stroke="#1E1B2E" strokeWidth="1.5" />
        <polygon points="157,122 168,84 179,122" fill="#FF6D00" stroke="#1E1B2E" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M161.2 108 H174.8 L173 102 H163 Z" fill="#F8FAFC" />
        <path d="M164.2 97 H171.8 L170.5 92.5 H165.5 Z" fill="#F8FAFC" />

        {/* Small floating location pin above road */}
        <g transform="translate(107, 16)">
          <path d="M13 2C6.9 2 2 6.8 2 12.7c0 7.7 11 18.3 11 18.3s11-10.6 11-18.3C24 6.8 19.1 2 13 2Z" fill="#EF4444" stroke="#1E1B2E" strokeWidth="1.6" />
          <circle cx="13" cy="12.5" r="4" fill="#FFF7ED" />
        </g>

        {/* Sun / warm dot */}
        <circle cx="192" cy="40" r="10" fill="#FDE047" opacity="0.9" />
      </svg>
    );
  }

  if (variant === "water") {
    return (
      <svg viewBox="0 0 240 164" fill="none" className="lp-svc-svg" aria-hidden="true">
        <defs>
          <linearGradient id="cp-drop-grad" x1="94" y1="24" x2="148" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="48%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
          <linearGradient id="cp-ripple-fill" x1="120" y1="118" x2="120" y2="152" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* Concentric water surface ripples */}
        <ellipse cx="120" cy="134" rx="76" ry="15" fill="url(#cp-ripple-fill)" />
        <ellipse cx="120" cy="134" rx="52" ry="9" stroke="#7DD3FC" strokeWidth="2" opacity="0.7" />
        <ellipse cx="120" cy="134" rx="28" ry="4.5" stroke="#BAE6FD" strokeWidth="1.8" opacity="0.85" />

        {/* Fresh green leaf sprouting behind left */}
        <path d="M84 114 C64 112 52 98 54 78 C74 78 88 92 84 114 Z" fill="#4ADE80" stroke="#14532D" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M82 111 L62 86" stroke="#166534" strokeWidth="1.6" strokeLinecap="round" />

        {/* Main cerulean blue water droplet */}
        <path
          d="M120 22 C120 22 82 67 82 94 C82 115 99 131 120 131 C141 131 158 115 158 94 C158 67 120 22 120 22 Z"
          fill="url(#cp-drop-grad)"
          stroke="#0C4A6E"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Crisp hand-drawn specular gloss highlights */}
        <path d="M101 88 C99 100 104 112 114 116" stroke="#E0F2FE" strokeWidth="4.5" strokeLinecap="round" opacity="0.85" />
        <circle cx="105" cy="74" r="3.8" fill="#E0F2FE" opacity="0.8" />
        {/* Inner shadow curve on right */}
        <path d="M140 82 C145 94 143 108 134 116" stroke="#075985" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />

        {/* Companion floating droplets */}
        <path d="M174 50 C174 50 164 62 164 69 C164 74.5 168.5 79 174 79 C179.5 79 184 74.5 184 69 C184 62 174 50 174 50 Z" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.5" />
        <circle cx="170.5" cy="68" r="1.8" fill="#E0F2FE" />
        <circle cx="189" cy="92" r="5" fill="#7DD3FC" stroke="#0C4A6E" strokeWidth="1.2" />
        <circle cx="62" cy="54" r="4.5" fill="#BAE6FD" opacity="0.85" />

        {/* Small sparkle crosses */}
        <path d="M150 36 V44 M146 40 H154" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
        <path d="M84 44 V50 M81 47 H87" stroke="#BAE6FD" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === "lights") {
    return (
      <svg viewBox="0 0 240 164" fill="none" className="lp-svc-svg" aria-hidden="true">
        <defs>
          <linearGradient id="cp-lamp-beam" x1="138" y1="40" x2="138" y2="148" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" stopOpacity="0.62" />
            <stop offset="55%" stopColor="#FACC15" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        {/* Crescent moon & stars */}
        <path d="M188 26 A13 13 0 1 0 202 44 A10 10 0 1 1 188 26 Z" fill="#FEF08A" />
        <circle cx="170" cy="24" r="1.8" fill="#FEF9C3" />
        <circle cx="208" cy="62" r="1.5" fill="#FEF9C3" />
        <path d="M52 28 V34 M49 31 H55" stroke="#FEF9C3" strokeWidth="1.6" strokeLinecap="round" />

        {/* Distant cozy building silhouettes with warm windows */}
        <rect x="28" y="96" width="38" height="52" rx="3" fill="#334155" />
        <rect x="35" y="106" width="7" height="9" rx="1" fill="#FDE68A" />
        <rect x="49" y="106" width="7" height="9" rx="1" fill="#FDE68A" opacity="0.5" />
        <rect x="35" y="123" width="7" height="9" rx="1" fill="#FDE68A" opacity="0.7" />
        <rect x="174" y="104" width="38" height="44" rx="3" fill="#293548" />
        <rect x="183" y="114" width="7" height="8" rx="1" fill="#FDE68A" opacity="0.8" />
        <rect x="196" y="114" width="7" height="8" rx="1" fill="#FDE68A" opacity="0.45" />

        {/* Warm glowing cone of light */}
        <polygon points="118,40 158,40 198,148 78,148" fill="url(#cp-lamp-beam)" />
        {/* Illuminated oval on sidewalk */}
        <ellipse cx="138" cy="148" rx="56" ry="7" fill="#FDE047" opacity="0.32" />

        {/* Sidewalk baseline */}
        <rect x="22" y="144" width="196" height="9" rx="4.5" fill="#475569" stroke="#1E293B" strokeWidth="1.4" />

        {/* Detailed curved lamppost */}
        <path d="M84 144 V50 C84 34 96 24 114 24 H136" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
        <path d="M84 144 V50 C84 34 96 24 114 24 H136" stroke="#64748B" strokeWidth="6" strokeLinecap="round" />
        {/* Base collar */}
        <rect x="75" y="136" width="18" height="9" rx="2" fill="#475569" stroke="#1E293B" strokeWidth="1.5" />

        {/* Lamp housing & glowing bulb */}
        <rect x="122" y="21" width="32" height="11" rx="4" fill="#334155" stroke="#1E293B" strokeWidth="1.6" />
        <ellipse cx="138" cy="34" rx="12" ry="7" fill="#FEF08A" />
        <ellipse cx="138" cy="34" rx="7" ry="4.5" fill="#FFFFFF" />

        {/* Shield / safety check badge accent */}
        <circle cx="192" cy="84" r="10" fill="#10B981" stroke="#064E3B" strokeWidth="1.5" opacity="0.92" />
        <path d="M188 84 L191 87 L197 80.5" stroke="#ECFDF5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 164" fill="none" className="lp-svc-svg" aria-hidden="true">
      <defs>
        <linearGradient id="cp-box-front" x1="60" y1="84" x2="180" y2="146" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
      </defs>

      {/* Playful hand-drawn confetti & stars */}
      <circle cx="48" cy="52" r="7" fill="#F43F5E" />
      <rect x="182" y="42" width="10" height="10" rx="2" fill="#FBBF24" transform="rotate(18 187 47)" />
      <polygon points="196,94 203,107 189,107" fill="#4ADE80" />
      <circle cx="54" cy="112" r="5" fill="#FDE047" />
      <path d="M174 28 V36 M170 32 H178" stroke="#F472B6" strokeWidth="2.2" strokeLinecap="round" />

      {/* Grounded shadow under ballot box */}
      <ellipse cx="120" cy="146" rx="68" ry="8" fill="#000" opacity="0.25" />

      {/* Ballot box lid & body */}
      <rect x="54" y="74" width="132" height="14" rx="4" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.8" />
      <rect x="62" y="86" width="116" height="58" rx="8" fill="url(#cp-box-front)" stroke="#0C4A6E" strokeWidth="1.8" />
      {/* Slot opening */}
      <rect x="82" y="78" width="76" height="6" rx="3" fill="#082F49" />
      {/* Subtle panel highlight on box */}
      <rect x="76" y="102" width="88" height="28" rx="5" fill="#0284C7" opacity="0.45" />
      <path d="M90 116 H150" stroke="#BAE6FD" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
      <path d="M102 123 H138" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" opacity="0.4" />

      {/* Crisp cream ballot card sliding into slot */}
      <g transform="rotate(-7 120 52)">
        <rect x="94" y="22" width="52" height="58" rx="6" fill="#FFFBEB" stroke="#1E293B" strokeWidth="1.8" />
        {/* Emerald green checkmark */}
        <path d="M107 49 L116 58 L134 39" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M104 66 H136" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Small amber & teal civic chat badge */}
      <circle cx="176" cy="128" r="11" fill="#FBBF24" stroke="#78350F" strokeWidth="1.5" />
      <path d="M172 128 H180 M176 124 V132" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Animated civic resolution storytelling graphic inside the dark centerpiece showcase card.
 */
export function StorytellingCivicGraphic() {
  const reduced = useReducedMotion();

  const stages = [
    { icon: MapPin, label: "Report Filed", sub: "Geo-tagged complaint" },
    { icon: ShieldCheck, label: "Routed", sub: "Verified department" },
    { icon: Activity, label: "In Progress", sub: "Live crew updates" },
    { icon: CheckCircle2, label: "Resolved", sub: "Public transparency" }
  ];

  return (
    <div className="lp-story-flow" aria-hidden="true">
      <svg viewBox="0 0 800 180" fill="none" className="lp-story-bg-svg">
        <path d="M0 164H800" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.5" />
        <path
          d="M80 96 C210 28, 300 160, 400 96 S590 28, 720 96"
          className="lp-story-path"
          strokeWidth="2.5"
          strokeDasharray="8 8"
          strokeLinecap="round"
        />
        {!reduced && (
          <m.circle
            r="6"
            className="lp-story-pulse-dot"
            initial={{ cx: 80, cy: 96 }}
            animate={{
              cx: [80, 240, 400, 560, 720],
              cy: [96, 62, 96, 62, 96],
              opacity: [0, 1, 1, 1, 0]
            }}
            transition={{ duration: 4.8, repeat: Infinity, ease: "linear" }}
          />
        )}
      </svg>

      <div className="lp-story-nodes">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <m.div
              key={stage.label}
              className="lp-story-node"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.45, delay: idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="lp-story-node-icon">
                <Icon size={20} />
              </span>
              <strong>{stage.label}</strong>
              <span>{stage.sub}</span>
            </m.div>
          );
        })}
      </div>
    </div>
  );
}
