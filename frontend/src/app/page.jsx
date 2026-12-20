"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform
} from "framer-motion";
import {
  ArrowRight,
  Activity,
  Building2,
  ClipboardCheck,
  FileText,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Vote,
  Bell,
  Droplets,
  Route,
  CloudRain,
  Trash2,
  Lightbulb,
  HeartPulse,
  Trees,
  Compass
} from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/constants";
import { StatusBadge } from "@/components/StatusBadge";
import { ErrorBanner, EmptyState } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import { AnimatedBarList, DonutMetric } from "@/components/Charts";
import {
  AnimatedCounter,
  HeroCivicGraphic,
  ServiceIllustration,
  StorytellingCivicGraphic
} from "@/components/LandingVisuals";

const EASE = [0.22, 1, 0.36, 1];

const SERVICE_CARDS = [
  {
    key: "roads",
    badge: "Fix it faster",
    title: "Roads & Drainage",
    description:
      "Report potholes, damaged pavements, and blocked storm drains with location pins and photo evidence.",
    href: "/issues",
    cta: "Explore issues"
  },
  {
    key: "water",
    badge: "Clean & reliable",
    title: "Water & Sanitation",
    description:
      "Flag pipeline leaks, water shortages, and overflowing waste bins for rapid municipal dispatch.",
    href: "/issues",
    cta: "Explore issues"
  },
  {
    key: "lights",
    badge: "Brighter streets",
    title: "Streetlights & Safety",
    description:
      "Keep public walkways well lit and secure by escalating faulty lights and neighborhood hazards.",
    href: "/issues",
    cta: "Explore issues"
  },
  {
    key: "polls",
    badge: "Shape your ward",
    title: "Community & Polls",
    description:
      "Cast one verified vote per proposal and help prioritize local budgets and civic improvements.",
    href: "/polls",
    cta: "Join polls"
  }
];

const CAPABILITIES = [
  { icon: FileText, label: "Unique Tracking IDs" },
  { icon: Building2, label: "Department Routing" },
  { icon: Bell, label: "Live Status Updates" },
  { icon: Vote, label: "Verified Polls" },
  { icon: ShieldCheck, label: "Public Accountability" }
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
  const [summary, setSummary] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deptLoading, setDeptLoading] = useState(true);
  const [error, setError] = useState("");
  const [deptError, setDeptError] = useState("");
  const reduced = useReducedMotion();
  const storyRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: storyRef,
    offset: ["start end", "end start"]
  });

  const parallaxWordLeft = useTransform(scrollYProgress, [0, 1], [-24, 24]);
  const parallaxWordRight = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const parallaxCorner = useTransform(scrollYProgress, [0, 1], [14, -14]);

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

  const loadDepartments = async () => {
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
  };

  useEffect(() => {
    loadSummary();
    loadDepartments();
  }, []);

  const reveal = reduced
    ? { initial: false, whileInView: { opacity: 1 } }
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: "some" },
        transition: { duration: 0.6, ease: EASE }
      };

  return (
    <MotionConfig reducedMotion="user">
      <div className="lp-page">
        {/* 1. FULL-BLEED CINEMATIC DIAGONAL HERO */}
        <section className="lp-hero-band">
          <div className="lp-hero-orb lp-hero-orb-a" aria-hidden="true" />
          <div className="lp-hero-orb lp-hero-orb-b" aria-hidden="true" />

          <div className="lp-container lp-hero-grid">
            <motion.div
              className="lp-hero-copy"
              initial={reduced ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EASE }}
            >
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
            </motion.div>

            <div className="lp-hero-visual">
              <HeroCivicGraphic />
            </div>
          </div>
        </section>

        {/* 2. OVERLAPPING FLOATING STATISTICS STRIP */}
        <section className="lp-stats-section" aria-label="Platform statistics">
          <div className="lp-container">
            <motion.div
              className="lp-stats-strip"
              initial={reduced ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.25, ease: EASE }}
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
            </motion.div>
          </div>
        </section>

        {/* 3. CIVIC SERVICE & CATEGORY SHOWCASE (4-Column Editorial Grid) */}
        <section className="lp-section lp-services-section">
          <div className="lp-floating-pill" aria-hidden="true" />
          <div className="lp-container">
            <motion.div className="lp-section-head-center" {...reveal}>
              <h2 className="lp-section-title">
                Empowering Cleaner, Safer Neighborhoods Across Every Service
              </h2>
              <p className="lp-section-subtitle">
                From everyday maintenance to community-wide priorities, CivicPulse
                connects residents directly with responsible municipal teams.
              </p>
            </motion.div>

            <div className="lp-services-grid">
              {SERVICE_CARDS.map((card, idx) => (
                <motion.article
                  key={card.key}
                  className="lp-service-card"
                  initial={reduced ? false : { opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.52, delay: idx * 0.08, ease: EASE }}
                >
                  <div className={`lp-service-media lp-service-media-${card.key}`}>
                    <span className="lp-service-tilt-badge">{card.badge}</span>
                    <ServiceIllustration variant={card.key} />
                  </div>
                  <div className="lp-service-body">
                    <h3 className="lp-service-title">
                      <span className="lp-service-dot" aria-hidden="true" />
                      {card.title}
                    </h3>
                    <p className="lp-service-desc">{card.description}</p>
                    <Link href={card.href} className="lp-service-link">
                      <span>{card.cta}</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. LARGE VISUAL STORYTELLING SECTION WITH OUTLINED TYPOGRAPHY */}
        <section className="lp-section lp-story-section" ref={storyRef}>
          <div className="lp-container lp-story-container">
            <motion.span
              className="lp-outline-word lp-outline-word-top"
              style={reduced ? undefined : { x: parallaxWordLeft }}
              aria-hidden="true"
            >
              better
            </motion.span>
            <motion.span
              className="lp-outline-word lp-outline-word-side"
              style={reduced ? undefined : { y: parallaxWordRight }}
              aria-hidden="true"
            >
              cities
            </motion.span>

            <motion.div
              className="lp-story-block-tl"
              style={reduced ? undefined : { y: parallaxCorner }}
              aria-hidden="true"
            />
            <motion.div
              className="lp-story-block-br"
              style={reduced ? undefined : { y: parallaxCorner }}
              aria-hidden="true"
            />

            <motion.div className="lp-story-frame" {...reveal}>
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
            </motion.div>

            {/* Capability Strip (echoes reference logo strip) */}
            <motion.div className="lp-capabilities" {...reveal}>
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
            </motion.div>
          </div>
        </section>

        {/* 5. HOW IT WORKS (3 Elegant Feature Cards) */}
        <section className="lp-section lp-workflow-section">
          <div className="lp-container">
            <motion.div className="lp-section-head-center" {...reveal}>
              <h2 className="lp-section-title">How CivicPulse Works</h2>
              <p className="lp-section-subtitle">
                Three transparent steps from spotting an issue to seeing it closed.
              </p>
            </motion.div>

            <div className="grid-3 lp-steps-grid">
              {[
                {
                  num: "1",
                  icon: null,
                  title: "Submit with tracking ID",
                  text: "Citizens file issues with category, location, and optional photo evidence. The backend assigns a unique tracking ID immediately."
                },
                {
                  num: null,
                  icon: ShieldCheck,
                  title: "Verified department routing",
                  text: "Administrators assign the responsible department and enforce valid status transitions from Pending to Resolved."
                },
                {
                  num: null,
                  icon: Vote,
                  title: "Citizen alerts & polls",
                  text: "Receive notifications on every status change and cast one verified vote per poll to guide local ward budgets."
                }
              ].map((step, idx) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.title}
                    className="step-card lp-step-card"
                    initial={reduced ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{ duration: 0.48, delay: idx * 0.08, ease: EASE }}
                  >
                    <span className="step-num">
                      {Icon ? <Icon size={16} /> : step.num}
                    </span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. OUR DEPARTMENTS (Real Backend Data) */}
        <section className="lp-section lp-departments-section" aria-labelledby="our-departments-heading">
          <div className="lp-container">
            <motion.div className="lp-section-head-center" {...reveal}>
              <span className="lp-dept-eyebrow">Our Departments</span>
              <h2 id="our-departments-heading" className="lp-section-title">
                Connecting Citizens with the Right Departments
              </h2>
              <p className="lp-section-subtitle">
                Every civic issue reaches the municipal department responsible for
                resolving it.
              </p>
            </motion.div>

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
                      initial={reduced ? false : { opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: "some" }}
                      transition={{ duration: 0.48, delay: idx * 0.06, ease: EASE }}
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
          </div>
        </section>

        {/* 7. LIVE PUBLIC REPORTS & RESOLUTION PULSE (Real API Data) */}
        <section className="lp-section lp-live-section">
          <div className="lp-container">
            <ErrorBanner message={error} onRetry={loadSummary} />

            <div className="split-grid lp-live-grid">
              <motion.div className="card lp-live-card" {...reveal}>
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
              </motion.div>

              <motion.div className="card form-stack lp-live-card" {...reveal}>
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
              </motion.div>
            </div>
          </div>
        </section>

        {/* 7. CLOSING CALL-TO-ACTION BAND */}
        <section className="lp-cta-band">
          <div className="lp-container">
            <motion.div className="lp-cta-inner" {...reveal}>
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
            </motion.div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
