"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Building2,
  ClipboardCheck,
  Sparkles,
  TrendingUp,
  Vote
} from "lucide-react";
import { api } from "@/lib/api";
import { AnimatedCounter, HeroCivicGraphic } from "@/components/LandingVisuals";
import { LP_EASE } from "@/components/landing/landingData";

const LandingServicesSection = dynamic(
  () => import("@/components/landing/LandingServicesSection")
);
const LandingStorySection = dynamic(
  () => import("@/components/landing/LandingStorySection")
);
const LandingLiveAndCta = dynamic(
  () => import("@/components/landing/LandingLiveAndCta")
);

export default function LandingPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reduced = useReducedMotion();

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/dashboard/public", { auth: false });
      setSummary(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const reveal = useMemo(
    () =>
      reduced
        ? { initial: false, whileInView: { opacity: 1 } }
        : {
            initial: { opacity: 0, y: 24 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: "some" },
            transition: { duration: 0.6, ease: LP_EASE }
          },
    [reduced]
  );

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <div className="lp-page">
          {/* 1. FULL-BLEED CINEMATIC DIAGONAL HERO */}
          <section className="lp-hero-band">
            <div className="lp-hero-orb lp-hero-orb-a" aria-hidden="true" />
            <div className="lp-hero-orb lp-hero-orb-b" aria-hidden="true" />

            <div className="lp-container lp-hero-grid">
              <div className="lp-hero-copy">
                <div className="lp-hero-badges">
                  <span className="lp-eyebrow">
                    <Activity size={13} />
                    <span>Live Municipal Operations</span>
                  </span>
                  <Link href="/login" className="lp-demo-pill">
                    <Sparkles size={12} />
                    <span>Demo Available</span>
                  </Link>
                </div>

                <h1 className="lp-hero-title">
                  Your City.{" "}
                  <em className="lp-hero-accent">Your Voice.</em>{" "}
                  Better Civic Services.
                </h1>

                <p className="lp-hero-text">
                  Report local street, water, lighting, and sanitation problems in
                  seconds. Follow every complaint with a unique tracking ID,
                  transparent department routing, and live community polls.
                </p>

                <div className="lp-hero-actions">
                  <Link href="/register" className="lp-btn-hero-primary">
                    <span>Report an Issue</span>
                    <ArrowRight size={16} />
                  </Link>
                  <Link href="/login" className="lp-btn-hero-secondary">
                    <span>Try Demo Account</span>
                  </Link>
                </div>

                <Link href="/issues" className="lp-hero-inline-link">
                  <span>Explore Public Issue Board</span>
                  <ArrowRight size={14} />
                </Link>
              </div>

              <div className="lp-hero-visual">
                <HeroCivicGraphic />
              </div>
            </div>
          </section>

          {/* 2. OVERLAPPING FLOATING STATISTICS STRIP */}
          <section className="lp-stats-section" aria-label="Platform statistics">
            <div className="lp-container">
              <m.div
                className="lp-stats-strip"
                initial={reduced ? false : { y: 16 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.5, ease: LP_EASE }}
              >
              <div className="lp-stat-cell">
                <span className="lp-stat-icon">
                  <ClipboardCheck size={20} />
                </span>
                <div className="lp-stat-content">
                  <strong>
                    <AnimatedCounter value={summary?.totalIssues} />
                  </strong>
                  <span>Reports logged</span>
                </div>
              </div>

              <div className="lp-stat-cell">
                <span className="lp-stat-icon lp-stat-icon-teal">
                  <TrendingUp size={20} />
                </span>
                <div className="lp-stat-content">
                  <strong>
                    <AnimatedCounter value={summary?.resolutionRate} suffix="%" />
                  </strong>
                  <span>Resolution rate</span>
                </div>
              </div>

              <div className="lp-stat-cell">
                <span className="lp-stat-icon lp-stat-icon-gold">
                  <Building2 size={20} />
                </span>
                <div className="lp-stat-content">
                  <strong>
                    <AnimatedCounter value={summary?.activeDepartments} />
                  </strong>
                  <span>Active departments</span>
                </div>
              </div>

              <div className="lp-stat-cell">
                <span className="lp-stat-icon lp-stat-icon-coral">
                  <Vote size={20} />
                </span>
                <div className="lp-stat-content">
                  <strong>
                    <AnimatedCounter value={summary?.activePolls} />
                  </strong>
                  <span>Open polls</span>
                </div>
              </div>
            </m.div>
          </div>
        </section>

        <LandingServicesSection reduced={reduced} reveal={reveal} />
        <LandingStorySection reduced={reduced} reveal={reveal} />
        <LandingLiveAndCta
          reduced={reduced}
          reveal={reveal}
          summary={summary}
          loading={loading}
          error={error}
          onRetry={loadSummary}
        />
      </div>
      </LazyMotion>
    </MotionConfig>
  );
}
