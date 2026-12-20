"use client";

import { useRef } from "react";
import Link from "next/link";
import { m, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { StorytellingCivicGraphic } from "@/components/LandingVisuals";
import { CAPABILITIES } from "./landingData";

export default function LandingStorySection({ reduced, reveal }) {
  const storyRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: storyRef,
    offset: ["start end", "end start"]
  });

  const parallaxWordLeft = useTransform(scrollYProgress, [0, 1], [-24, 24]);
  const parallaxWordRight = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const parallaxCorner = useTransform(scrollYProgress, [0, 1], [14, -14]);

  return (
    <section className="lp-section lp-story-section" ref={storyRef}>
      <div className="lp-container lp-story-container">
        <m.span
          className="lp-outline-word lp-outline-word-top"
          style={reduced ? undefined : { x: parallaxWordLeft }}
          aria-hidden="true"
        >
          better
        </m.span>
        <m.span
          className="lp-outline-word lp-outline-word-side"
          style={reduced ? undefined : { y: parallaxWordRight }}
          aria-hidden="true"
        >
          cities
        </m.span>

        <m.div
          className="lp-story-block-tl"
          style={reduced ? undefined : { y: parallaxCorner }}
          aria-hidden="true"
        />
        <m.div
          className="lp-story-block-br"
          style={reduced ? undefined : { y: parallaxCorner }}
          aria-hidden="true"
        />

        <m.div className="lp-story-frame" {...reveal}>
          <div className="lp-story-frame-head">
            <span className="lp-story-eyebrow">Municipal Accountability</span>
            <h2 className="lp-story-title">
              Real-Time Tracking,{" "}
              <em className="lp-story-accent">From Report to Resolution</em>
            </h2>
            <p className="lp-story-sub">
              Every submitted issue receives a unique ID, enters a verified
              department workflow, and delivers transparent status updates to
              citizens at each step.
            </p>
          </div>

          <StorytellingCivicGraphic />

          <div className="lp-story-actions">
            <Link href="/issues" className="lp-btn-hero-primary">
              <span>View Live Public Board</span>
              <ArrowRight size={16} />
            </Link>
            <Link href="/login" className="lp-btn-hero-secondary">
              <span>Try Demo Account</span>
            </Link>
          </div>
        </m.div>

        {/* Capability Strip */}
        <m.div className="lp-capabilities" {...reveal}>
          <span className="lp-capabilities-label">
            BUILT FOR TRANSPARENT MUNICIPAL OPERATIONS WITH
          </span>
          <div className="lp-capabilities-row">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div key={cap.label} className="lp-cap-tile">
                  <Icon size={16} />
                  <span>{cap.label}</span>
                </div>
              );
            })}
          </div>
        </m.div>
      </div>
    </section>
  );
}
