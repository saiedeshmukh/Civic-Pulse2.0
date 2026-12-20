"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Activity, Vote } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/constants";
import { StatusBadge } from "@/components/StatusBadge";
import { ErrorBanner, EmptyState } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import { AnimatedBarList, DonutMetric } from "@/components/Charts";

export default function LandingPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = async () => {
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
  };

  useEffect(() => {
    loadSummary();
  }, []);

  return (
    <div className="page-stack">
      <section className="hero">
        <div>
          <span className="hero-eyebrow">
            <Activity size={13} /> Live Municipal Operations
          </span>
          <h1 className="hero-title">
            Transparent civic reporting, built for real accountability.
          </h1>
          <p className="hero-text">
            Report street, water, lighting, and sanitation issues in seconds.
            Follow every complaint through review, assignment, and resolution —
            and shape neighborhood priorities with live community polls.
          </p>
          <div className="hero-actions">
            <Link href="/register" className="btn-primary">
              <span>Report an Issue</span>
              <ArrowRight size={16} />
            </Link>
            <Link href="/issues" className="btn-outline">
              Explore Public Board
            </Link>
          </div>
        </div>

        <div className="hero-stats-box">
          <div className="hero-stat">
            <strong>{summary ? summary.totalIssues : "—"}</strong>
            <span>Reports logged</span>
          </div>
          <div className="hero-stat">
            <strong>{summary ? `${summary.resolutionRate}%` : "—"}</strong>
            <span>Resolution rate</span>
          </div>
          <div className="hero-stat">
            <strong>{summary ? summary.activeDepartments : "—"}</strong>
            <span>Active departments</span>
          </div>
          <div className="hero-stat">
            <strong>{summary ? summary.activePolls : "—"}</strong>
            <span>Open polls</span>
          </div>
        </div>
      </section>

      <ErrorBanner message={error} onRetry={loadSummary} />

      <section className="grid-3">
        <div className="step-card">
          <span className="step-num">1</span>
          <h3>Submit with tracking ID</h3>
          <p>
            Citizens file issues with category, location, and optional photo
            evidence. The backend assigns a unique tracking ID immediately.
          </p>
        </div>
        <div className="step-card">
          <span className="step-num"><ShieldCheck size={16} /></span>
          <h3>Verified department routing</h3>
          <p>
            Administrators assign the responsible department and enforce valid
            status transitions from Pending to Resolved.
          </p>
        </div>
        <div className="step-card">
          <span className="step-num"><Vote size={16} /></span>
          <h3>Citizen alerts & polls</h3>
          <p>
            Receive notifications on every status change and cast one verified
            vote per poll to guide local ward budgets.
          </p>
        </div>
      </section>

      <section className="split-grid">
        <div className="card">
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
        </div>

        <div className="card form-stack">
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
            <h3 style={{ fontSize: 13.5, marginBottom: 12, color: "var(--ivory-soft)" }}>
              Reports by category
            </h3>
            <AnimatedBarList
              items={summary?.categoryBreakdown || []}
              labelKey="category"
              valueKey="count"
              emptyText="No category data yet."
            />
          </div>
        </div>
      </section>
    </div>
  );
}
