"use client";

import Link from "next/link";
import { m } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { formatDate } from "@/lib/constants";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import { AnimatedBarList, DonutMetric } from "@/components/Charts";
import { LP_EASE, WORKFLOW_STEPS } from "./landingData";

export default function LandingLiveAndCta({
  reduced,
  reveal,
  summary,
  loading,
  error,
  onRetry
}) {
  return (
    <>
      {/* 5. HOW IT WORKS */}
      <section className="lp-section lp-workflow-section">
        <div className="lp-container">
          <m.div className="lp-section-head-center" {...reveal}>
            <h2 className="lp-section-title">How CivicPulse Works</h2>
            <p className="lp-section-subtitle">
              Three transparent steps from spotting an issue to seeing it closed.
            </p>
          </m.div>

          <div className="grid-3 lp-steps-grid">
            {WORKFLOW_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <m.div
                  key={step.title}
                  className="step-card lp-step-card"
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.48, delay: idx * 0.08, ease: LP_EASE }}
                >
                  <span className="step-num">
                    {Icon ? <Icon size={16} /> : step.num}
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </m.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. LIVE PUBLIC REPORTS & RESOLUTION PULSE */}
      <section className="lp-section lp-live-section">
        <div className="lp-container">
          <ErrorBanner message={error} onRetry={onRetry} />

          <div className="split-grid lp-live-grid">
            <m.div className="card lp-live-card" {...reveal}>
              <div className="card-header">
                <h2 className="card-title">Recent public reports</h2>
                <Link href="/issues" className="link-accent">
                  View all
                </Link>
              </div>

              {loading ? (
                <SkeletonList rows={4} />
              ) : !summary || summary.recentIssues.length === 0 ? (
                <EmptyState
                  title="No issues reported yet"
                  message="Recent community complaints will appear here once filed."
                />
              ) : (
                <div className="row-list">
                  {summary.recentIssues.map((issue) => (
                    <Link
                      key={issue._id}
                      href={`/issues/${issue.trackingId}`}
                      className="row-item"
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0, flex: 1 }}>
                        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <span className="tracking-code">{issue.trackingId}</span>
                          <strong style={{ overflowWrap: "break-word" }}>{issue.title}</strong>
                        </div>
                        <span
                          style={{
                            fontSize: 12.5,
                            color: "var(--ivory-muted)",
                            display: "inline-flex",
                            gap: 10,
                            alignItems: "center",
                            flexWrap: "wrap"
                          }}
                        >
                          <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                            <MapPin size={12} /> {issue.location}
                          </span>
                          <span>{issue.category}</span>
                          <span>{formatDate(issue.createdAt)}</span>
                        </span>
                      </div>
                      <StatusBadge status={issue.status} />
                    </Link>
                  ))}
                </div>
              )}
            </m.div>

            <m.div className="card form-stack lp-live-card" {...reveal}>
              <h2 className="card-title">Resolution pulse</h2>
              <DonutMetric
                value={summary?.resolvedIssues || 0}
                total={summary?.totalIssues || 0}
                label="Resolved"
                sublabel={
                  summary
                    ? `${summary.resolvedIssues} of ${summary.totalIssues} reports closed`
                    : "Connecting to live database..."
                }
              />
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: "var(--ivory-soft)" }}>
                  Reports by category
                </h3>
                <AnimatedBarList
                  items={summary?.categoryBreakdown || []}
                  labelKey="category"
                  valueKey="count"
                  emptyText="No category data yet."
                />
              </div>
            </m.div>
          </div>
        </div>
      </section>

      {/* 7. CLOSING CALL-TO-ACTION BAND */}
      <section className="lp-cta-band">
        <div className="lp-container">
          <m.div className="lp-cta-inner" {...reveal}>
            <h2 className="lp-cta-title">
              Ready to shape a more responsive city?
            </h2>
            <p className="lp-cta-sub">
              Start filing reports in seconds or explore the Citizen, Department,
              and Administrator portals right away using the built-in demo login.
            </p>
            <div className="lp-hero-actions lp-cta-actions">
              <Link href="/register" className="lp-btn-hero-primary">
                <span>Report an Issue</span>
                <ArrowRight size={16} />
              </Link>
              <Link href="/login" className="lp-btn-hero-secondary">
                <span>Try Demo Account</span>
              </Link>
            </div>
          </m.div>
        </div>
      </section>
    </>
  );
}
