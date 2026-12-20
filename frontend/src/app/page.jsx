"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  CloudRain,
  Compass,
  Droplets,
  HeartPulse,
  Lightbulb,
  Route,
  Search,
  Trash2,
  Trees
} from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/constants";
import { StatusBadge } from "@/components/StatusBadge";
import { ErrorBanner, EmptyState } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import { AnimatedBarList } from "@/components/Charts";
import { CivicSkylineArt, ServiceIllustration } from "@/components/LandingVisuals";

const EASE = [0.22, 1, 0.36, 1];

const SERVICE_AREAS = [
  {
    key: "roads",
    index: "A",
    title: "Roads & Drainage",
    description:
      "Potholes, damaged pavements, and blocked storm drains routed to public works with photo evidence.",
    href: "/issues?category=Roads",
    cta: "Browse road reports"
  },
  {
    key: "water",
    index: "B",
    title: "Water & Sanitation",
    description:
      "Pipeline leaks, low pressure alerts, and missed waste collection escalated directly to utility teams.",
    href: "/issues?category=Water",
    cta: "Browse water reports"
  },
  {
    key: "lights",
    index: "C",
    title: "Streetlights & Safety",
    description:
      "Outages on public walkways, damaged poles, and neighborhood hazards tracked until inspected.",
    href: "/issues?category=Streetlights",
    cta: "Browse lighting reports"
  },
  {
    key: "polls",
    index: "D",
    title: "Community Polls",
    description:
      "One verified vote per resident on local ward priorities, maintenance schedules, and civic budgets.",
    href: "/polls",
    cta: "Open active polls"
  }
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Complaint logged",
    detail:
      "A resident files the issue with location, category, and optional photos. A unique tracking ID is issued right away."
  },
  {
    step: "02",
    title: "Review & department routing",
    detail:
      "Municipal staff verify submitted details and assign the responsible department based on service area."
  },
  {
    step: "03",
    title: "Field progress & remarks",
    detail:
      "Department officers update complaint status and post plain-language remarks as repair work proceeds."
  },
  {
    step: "04",
    title: "Verified closure",
    detail:
      "When resolved, the reporter is notified automatically and the complete status log remains publicly traceable."
  }
];

function getDepartmentIcon(dept) {
  const haystack = `${dept?.name || ""} ${dept?.code || ""} ${(dept?.categories || []).join(" ")}`.toLowerCase();
  if (haystack.includes("water") || haystack.includes("wtr")) return Droplets;
  if (haystack.includes("road") || haystack.includes("infra") || haystack.includes("rds")) return Route;
  if (haystack.includes("drain") || haystack.includes("storm") || haystack.includes("drn")) return CloudRain;
  if (haystack.includes("sanit") || haystack.includes("waste") || haystack.includes("garbage") || haystack.includes("san")) return Trash2;
  if (haystack.includes("light") || haystack.includes("electr") || haystack.includes("elc")) return Lightbulb;
  if (haystack.includes("health") || haystack.includes("medical") || haystack.includes("hlt")) return HeartPulse;
  if (haystack.includes("park") || haystack.includes("garden") || haystack.includes("pks")) return Trees;
  if (haystack.includes("plan") || haystack.includes("town") || haystack.includes("urban")) return Compass;
  return Building2;
}

export default function LandingPage() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [summary, setSummary] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deptLoading, setDeptLoading] = useState(true);
  const [error, setError] = useState("");
  const [deptError, setDeptError] = useState("");
  const [lookupId, setLookupId] = useState("");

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

  const loadDepartments = useCallback(async () => {
    setDeptLoading(true);
    setDeptError("");
    try {
      const res = await api.get("/departments", {
        auth: false,
        params: { activeOnly: "true" }
      });
      setDepartments(res.data || []);
    } catch (err) {
      setDeptError(err.message);
    } finally {
      setDeptLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
    loadDepartments();
  }, [loadSummary, loadDepartments]);

  const handleLookup = (e) => {
    e.preventDefault();
    const cleaned = lookupId.trim().toUpperCase();
    if (!cleaned) {
      router.push("/issues");
      return;
    }
    router.push(`/issues/${encodeURIComponent(cleaned)}`);
  };

  const totalIssues = summary?.totalIssues ?? null;
  const resolvedIssues = summary?.resolvedIssues ?? null;
  const openIssues =
    totalIssues !== null && resolvedIssues !== null
      ? Math.max(0, totalIssues - resolvedIssues)
      : null;
  const resolutionRate = summary?.resolutionRate ?? null;
  const recentIssues = summary?.recentIssues || [];

  return (
    <MotionConfig reducedMotion="user">
      <div className="gz-page">
        {/* MASTHEAD DATELINE */}
        <div className="gz-dateline">
          <span className="gz-dateline-title">CivicPulse Public Register</span>
        </div>

        {/* ASYMMETRIC EDITORIAL OPENING + ARCHITECTURAL MUNICIPAL SKYLINE */}
        <section className="gz-opening">
          <div className="gz-opening-main">
            <h1 className="gz-display">
              Public works, tracked in the open from report to repair.
            </h1>
            <p className="gz-lead">
              A shared municipal ledger connecting residents, city administrators,
              and field departments. Every complaint receives a tracking ID, an
              assigned owner, and an auditable timeline.
            </p>
            <div className="gz-cta-row">
              <Link href="/register" className="btn-primary">
                <span>File a complaint</span>
                <ArrowRight size={15} />
              </Link>
              <Link href="/login" className="gz-underline-link">
                Sign in or try demo accounts
              </Link>
            </div>

            <form onSubmit={handleLookup} className="gz-inline-lookup" aria-label="Complaint tracking lookup">
              <div className="gz-lookup-input-wrap">
                <Search size={14} className="gz-lookup-icon" aria-hidden="true" />
                <input
                  id="gz-track-input"
                  type="text"
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                  placeholder="Track by ID (e.g. CP-2026-1001)"
                  aria-label="Enter complaint tracking ID"
                  autoComplete="off"
                />
              </div>
              <button type="submit" className="btn-outline">
                Lookup
              </button>
            </form>
          </div>

          <div className="gz-opening-visual">
            <CivicSkylineArt />
          </div>
        </section>

        <ErrorBanner message={error} onRetry={loadSummary} />

        {/* 01 / LIVE PUBLIC REGISTER FIRST */}
        <section className="gz-section">
          <div className="gz-section-bar">
            <span className="gz-section-idx">01</span>
            <span className="gz-section-tag">Public register</span>
            <Link href="/issues" className="gz-section-action">
              Open full searchable board <ArrowRight size={13} />
            </Link>
          </div>

          <div className="gz-register-grid">
            <aside className="gz-register-rail">
              <div className="gz-big-stat">
                <span className="gz-micro-label">City-wide resolution rate</span>
                <strong className="gz-big-num">
                  {resolutionRate !== null ? `${resolutionRate}%` : "—"}
                </strong>
                <p className="gz-big-caption">
                  {resolvedIssues ?? "—"} closed of {totalIssues ?? "—"} logged · {openIssues ?? "—"} currently open
                </p>
              </div>

              <div className="gz-rail-divider" />

              <div>
                <span className="gz-micro-label" style={{ marginBottom: 12, display: "block" }}>
                  Complaints by category
                </span>
                <AnimatedBarList
                  items={summary?.categoryBreakdown || []}
                  labelKey="category"
                  valueKey="count"
                  emptyText="Categories populate as reports arrive."
                />
              </div>
            </aside>

            <div className="gz-ledger-col">
              <div className="gz-ledger-intro">
                <h2>Recent complaints across wards</h2>
                <p>Select any tracking ID to inspect department remarks and full status history.</p>
              </div>

              {loading ? (
                <SkeletonList rows={5} />
              ) : recentIssues.length === 0 ? (
                <EmptyState
                  title="No public complaints yet"
                  message="Submitted issues will appear here automatically."
                />
              ) : (
                <div className="gz-table-wrap">
                  <table className="gz-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Issue &amp; location</th>
                        <th>Department</th>
                        <th>Status</th>
                        <th className="gz-col-right">Filed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentIssues.map((issue) => (
                        <tr
                          key={issue._id}
                          className="gz-table-row-link"
                          onClick={() => router.push(`/issues/${issue.trackingId}`)}
                        >
                          <td data-label="ID">
                            <Link
                              href={`/issues/${issue.trackingId}`}
                              className="tracking-code"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {issue.trackingId}
                            </Link>
                          </td>
                          <td data-label="Issue">
                            <Link
                              href={`/issues/${issue.trackingId}`}
                              className="gz-row-title"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {issue.title}
                            </Link>
                            <span className="gz-row-sub">
                              {issue.category} · {issue.location}
                            </span>
                          </td>
                          <td data-label="Department" className="gz-row-dept">
                            {issue.assignedDepartment?.name || (
                              <span className="gz-unassigned">Unassigned</span>
                            )}
                          </td>
                          <td data-label="Status">
                            <StatusBadge status={issue.status} />
                          </td>
                          <td data-label="Filed" className="gz-col-right gz-row-date">
                            {formatDate(issue.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 02 / SERVICE AREAS */}
        <section className="gz-section">
          <div className="gz-section-bar">
            <span className="gz-section-idx">02</span>
            <span className="gz-section-tag">Service areas</span>
            <span className="gz-section-note">Direct routing to responsible municipal teams</span>
          </div>

          <div className="gz-spread-grid">
            {SERVICE_AREAS.map((area) => (
              <article key={area.key} className="gz-spread-item">
                <div className={`gz-spread-art gz-art-${area.key}`}>
                  <ServiceIllustration variant={area.key} />
                </div>
                <div className="gz-spread-copy">
                  <span className="gz-spread-index">{area.index}</span>
                  <h3>{area.title}</h3>
                  <p>{area.description}</p>
                  <Link href={area.href} className="gz-spread-link">
                    <span>{area.cta}</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 03 / ACCOUNTABILITY WORKFLOW */}
        <section className="gz-section">
          <div className="gz-section-bar">
            <span className="gz-section-idx">03</span>
            <span className="gz-section-tag">Accountability workflow</span>
            <span className="gz-section-note">Every transition logged and timestamped</span>
          </div>

          <div className="gz-process-split">
            <div className="gz-process-rail">
              <h2>How a complaint moves to closure</h2>
              <p>
                Status updates follow a controlled sequence enforced by the API.
                Citizens receive automatic notifications whenever a report is
                assigned, updated, or resolved.
              </p>
              <div className="gz-lifecycle-inline" aria-label="Status sequence">
                <span>Pending</span>
                <span aria-hidden="true">→</span>
                <span>Under Review</span>
                <span aria-hidden="true">→</span>
                <span>Assigned</span>
                <span aria-hidden="true">→</span>
                <span>In Progress</span>
                <span aria-hidden="true">→</span>
                <span>Resolved</span>
              </div>
            </div>

            <ol className="gz-process-list">
              {WORKFLOW_STEPS.map((item) => (
                <li key={item.step} className="gz-process-row">
                  <span className="gz-process-num">{item.step}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 04 / OUR DEPARTMENTS (Real Backend Data) */}
        <section className="gz-section lp-departments-section" aria-labelledby="our-departments-heading">
          <div className="gz-section-bar">
            <span className="gz-section-idx">04</span>
            <span className="gz-section-tag">Our departments</span>
            <span className="gz-section-note">Live roster from municipal records</span>
          </div>

          <div className="lp-dept-head">
            <h2 id="our-departments-heading" className="lp-dept-heading">
              Connecting Citizens with the Right Departments
            </h2>
            <p className="lp-dept-sub">
              Every civic issue reaches the municipal department responsible for
              resolving it.
            </p>
          </div>

          <ErrorBanner message={deptError} onRetry={loadDepartments} />

          {deptLoading ? (
            <div className="lp-dept-grid">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="lp-dept-card lp-dept-skeleton">
                  <div className="lp-dept-card-top">
                    <span className="skeleton" style={{ width: 46, height: 46, borderRadius: 12 }} />
                    <span className="skeleton skeleton-pill" style={{ width: 52, height: 24 }} />
                  </div>
                  <div className="skeleton skeleton-line w-60" style={{ height: 18 }} />
                  <div className="skeleton skeleton-line w-100" />
                  <div className="skeleton skeleton-line w-80" />
                </div>
              ))}
            </div>
          ) : !deptError && departments.length === 0 ? (
            <EmptyState
              title="No departments available"
              message="Active municipal departments will appear here once configured."
            />
          ) : (
            <div className="lp-dept-grid">
              {departments.map((dept, idx) => {
                const Icon = getDepartmentIcon(dept);
                const total = dept.stats?.totalIssues ?? 0;
                const resolved = dept.stats?.resolvedIssues ?? 0;
                return (
                  <motion.article
                    key={dept._id || dept.code}
                    className="lp-dept-card"
                    initial={reduced ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE }}
                  >
                    <div className="lp-dept-card-top">
                      <span className="lp-dept-icon" aria-hidden="true">
                        <Icon size={22} strokeWidth={1.9} />
                      </span>
                      {dept.code && (
                        <span className="tracking-code lp-dept-code">{dept.code}</span>
                      )}
                    </div>
                    <h3 className="lp-dept-title">{dept.name}</h3>
                    <p className="lp-dept-desc">
                      {dept.description ||
                        "Handles assigned municipal issues and service requests."}
                    </p>
                    <div className="lp-dept-meta">
                      <span>{total} {total === 1 ? "report" : "reports"}</span>
                      <span className="lp-dept-meta-sep" aria-hidden="true">·</span>
                      <span>{resolved} resolved</span>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* QUIET OPEN CLOSING ROW */}
        <section className="gz-closing">
          <div>
            <h2>File a report or inspect the staff desks</h2>
            <p>
              Register as a citizen to log complaints and vote in ward polls, or
              sign in with a seeded account to explore administration and department queues.
            </p>
          </div>
          <div className="gz-cta-row">
            <Link href="/register" className="btn-primary">
              <span>Create citizen account</span>
              <ArrowRight size={15} />
            </Link>
            <Link href="/login" className="btn-outline">
              Sign in
            </Link>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
