"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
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
 * Hero layered civic city illustration echoing the bold framed visual
 * from the editorial reference layout. Uses CSS vars so both themes adapt cleanly.
 */
export function HeroCivicGraphic() {
  const reduced = useReducedMotion();

  return (
    <div className="lp-hero-art" aria-hidden="true">
      {/* Backing rounded architectural panel */}
      <motion.div
        className="lp-hero-backdrop-shape"
        initial={reduced ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Corner curved accent block (signature reference motif) */}
      <motion.div
        className="lp-hero-corner-shape"
        animate={reduced ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: FLOAT_EASE }}
      />

      {/* Main illustrated civic skyline card */}
      <motion.div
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
            <motion.circle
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
      </motion.div>

      {/* Floating UI status chips */}
      <motion.div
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
      </motion.div>

      <motion.div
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
      </motion.div>
    </div>
  );
}

/**
 * 4 bespoke minimal category illustrations for the editorial 4-column card showcase.
 */
export function ServiceIllustration({ variant }) {
  if (variant === "roads") {
    return (
      <svg viewBox="0 0 220 156" fill="none" className="lp-svc-svg" aria-hidden="true">
        <circle cx="164" cy="40" r="24" className="lp-svc-shape-soft" />
        <path d="M56 156L94 46H126L164 156H56Z" className="lp-svc-road" />
        <path d="M110 56V146" className="lp-svc-dash" strokeWidth="4" strokeDasharray="12 12" strokeLinecap="round" />
        <path d="M40 120H72M148 120H180" className="lp-svc-wave" strokeWidth="4" strokeLinecap="round" />
        <polygon points="154,108 166,76 178,108" className="lp-svc-accent" />
        <rect x="150" y="108" width="32" height="6" rx="3" className="lp-svc-accent" />
        <rect x="159" y="89" width="14" height="5" rx="1" className="lp-svc-contrast" />
        <rect x="44" y="66" width="22" height="22" rx="6" className="lp-svc-accent-alt" transform="rotate(-12 55 77)" />
      </svg>
    );
  }
  if (variant === "water") {
    return (
      <svg viewBox="0 0 220 156" fill="none" className="lp-svc-svg" aria-hidden="true">
        <circle cx="58" cy="46" r="26" className="lp-svc-shape-soft" />
        <path d="M110 26C110 26 76 68 76 92C76 110.8 91.2 126 110 126C128.8 126 144 110.8 144 92C144 68 110 26 110 26Z" className="lp-svc-accent-alt" />
        <path d="M97 93C97 101 102 108 110 110" className="lp-svc-contrast-stroke" strokeWidth="4.5" strokeLinecap="round" />
        <rect x="42" y="128" width="136" height="10" rx="5" className="lp-svc-road" />
        <circle cx="158" cy="54" r="9" className="lp-svc-accent" />
        <circle cx="176" cy="76" r="5" className="lp-svc-dash-fill" />
      </svg>
    );
  }
  if (variant === "lights") {
    return (
      <svg viewBox="0 0 220 156" fill="none" className="lp-svc-svg" aria-hidden="true">
        <path d="M74 148V50C74 36 86 28 100 28H126" className="lp-svc-road" strokeWidth="8" strokeLinecap="round" />
        <rect x="116" y="24" width="24" height="10" rx="4" className="lp-svc-accent" />
        <polygon points="104,34 152,34 182,148 74,148" className="lp-svc-beam" />
        <circle cx="128" cy="36" r="10" className="lp-svc-accent-warm" />
        <circle cx="164" cy="52" r="6" className="lp-svc-dash-fill" />
        <circle cx="48" cy="84" r="16" className="lp-svc-shape-soft" />
        <path d="M52 148H182" className="lp-svc-road" strokeWidth="6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 156" fill="none" className="lp-svc-svg" aria-hidden="true">
      <circle cx="162" cy="48" r="24" className="lp-svc-shape-soft" />
      <rect x="54" y="76" width="112" height="62" rx="10" className="lp-svc-road" />
      <rect x="74" y="68" width="72" height="8" rx="4" className="lp-svc-accent" />
      <rect x="92" y="28" width="44" height="48" rx="6" className="lp-svc-contrast" transform="rotate(-8 114 52)" />
      <path d="M104 51L112 59L126 43" className="lp-svc-accent-stroke" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="52" cy="54" r="10" className="lp-svc-accent-alt" />
      <circle cx="176" cy="116" r="8" className="lp-svc-accent-warm" />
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
          <motion.circle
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
            <motion.div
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
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
