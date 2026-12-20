"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";

const LIFECYCLE = ["Pending", "Under Review", "Assigned", "In Progress", "Resolved"];

function getStageIndex(status) {
  const idx = LIFECYCLE.indexOf(status);
  return idx === -1 ? 0 : idx;
}

function CitizenDashboardContent() {
  const router = useRouter();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/dashboard/citizen");
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = data?.stats || {};
  const myTotal = stats.myTotal ?? 0;
  const myPending = stats.myPending ?? 0;
  const myInProgress = stats.myInProgress ?? 0;
  const myResolved = stats.myResolved ?? 0;
  const resolvedPct = myTotal > 0 ? Math.round((myResolved / myTotal) * 100) : 0;
  const activePct = myTotal > 0 ? Math.round((myInProgress / myTotal) * 100) : 0;
  const pendingPct = myTotal > 0 ? Math.round((myPending / myTotal) * 100) : 0;

  const recentIssues = useMemo(() => data?.recentIssues || [], [data]);

  const filteredIssues = useMemo(() => {
    if (tab === "pending") return recentIssues.filter((i) => i.status === "Pending");
    if (tab === "active") {
      return recentIssues.filter((i) =>
        ["Under Review", "Assigned", "In Progress"].includes(i.status)
      );
    }
    if (tab === "resolved") return recentIssues.filter((i) => i.status === "Resolved");
    return recentIssues;
  }, [recentIssues, tab]);

  const activeSpotlight = useMemo(
    () => recentIssues.find((i) => i.status !== "Resolved" && i.status !== "Rejected") || null,
    [recentIssues]
  );

  const stageIdx = activeSpotlight ? getStageIndex(activeSpotlight.status) : 0;

  return (
    <div className="cb-shell">
      {/* LEFT MAIN CASEBOOK (No top 4-card KPI strip!) */}
      <div className="cb-main">
        <header className="cb-head">
          <div>
            <span className="cb-eyebrow">
              Citizen casebook{user?.ward ? ` · ${user.ward}` : ""}
            </span>
            <h1 className="cb-title">{user?.name || "Resident portal"}</h1>
          </div>
          <div className="cb-head-actions">
            <Link href="/report" className="btn-primary">
              <Plus size={15} />
              <span>File complaint</span>
            </Link>
          </div>
        </header>

        <ErrorBanner message={error} onRetry={load} />

        {/* ACTIVE COMPLAINT SPOTLIGHT with inline 5-stage progress rail */}
        {!loading && activeSpotlight && (
          <section className="cb-spotlight" aria-label="Latest open complaint progress">
            <div className="cb-spotlight-top">
              <span className="cb-spotlight-label">Latest active case</span>
              <span className="tracking-code">{activeSpotlight.trackingId}</span>
            </div>

            <div className="cb-spotlight-body">
              <div className="cb-spotlight-copy">
                <h2>{activeSpotlight.title}</h2>
                <p>
                  {activeSpotlight.category} · {activeSpotlight.assignedDepartment?.name || "Awaiting department assignment"} · Filed {formatDate(activeSpotlight.createdAt)}
                </p>
              </div>
              <Link
                href={`/issues/${activeSpotlight.trackingId}`}
                className="btn-outline btn-sm"
              >
                Track timeline <ArrowRight size={13} />
              </Link>
            </div>

            <ol className="cb-stage-track" aria-label={`Status: ${activeSpotlight.status}`}>
              {LIFECYCLE.map((stage, idx) => {
                const state =
                  idx < stageIdx ? "is-done" : idx === stageIdx ? "is-current" : "";
                return (
                  <li key={stage} className={`cb-stage ${state}`}>
                    <span className="cb-stage-bar" aria-hidden="true" />
                    <span className="cb-stage-name">{stage}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* INTERACTIVE CASE LEDGER with inline filter tabs */}
        <section className="cb-ledger">
          <div className="cb-ledger-head">
            <div className="cb-tabs" role="tablist" aria-label="Filter recent complaints">
              {[
                { key: "all", label: "All recent", count: recentIssues.length },
                { key: "pending", label: "Pending", count: recentIssues.filter((i) => i.status === "Pending").length },
                {
                  key: "active",
                  label: "Active",
                  count: recentIssues.filter((i) =>
                    ["Under Review", "Assigned", "In Progress"].includes(i.status)
                  ).length
                },
                { key: "resolved", label: "Resolved", count: recentIssues.filter((i) => i.status === "Resolved").length }
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.key}
                  className={`cb-tab ${tab === item.key ? "is-active" : ""}`}
                  onClick={() => setTab(item.key)}
                >
                  <span>{item.label}</span>
                  <span className="cb-tab-count">{item.count}</span>
                </button>
              ))}
            </div>
            <Link href="/my-issues" className="cb-more-link">
              Full history <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <SkeletonList rows={4} />
          ) : filteredIssues.length === 0 ? (
            <EmptyState
              title={tab === "all" ? "No complaints filed yet" : "No complaints in this view"}
              message={
                tab === "all"
                  ? "Submit a report for roads, sanitation, lighting, or water to receive a tracking ID."
                  : "Try another filter tab or open your full complaint history."
              }
              action={
                tab === "all" ? (
                  <Link href="/report" className="btn-primary btn-sm">
                    File complaint
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="gz-table-wrap">
              <table className="gz-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Complaint</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th className="gz-col-right">Filed</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIssues.map((issue) => (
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
                      <td data-label="Complaint">
                        <Link
                          href={`/issues/${issue.trackingId}`}
                          className="gz-row-title"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {issue.title}
                        </Link>
                        <span className="gz-row-sub">{issue.category}</span>
                      </td>
                      <td data-label="Department" className="gz-row-dept">
                        {issue.assignedDepartment?.name || (
                          <span className="gz-unassigned">Awaiting routing</span>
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
        </section>
      </div>

      {/* RIGHT INSPECTOR RAIL (Separated by single vertical rule on open canvas) */}
      <aside className="cb-rail" aria-label="Personal summary and shortcuts">
        <section className="cb-rail-block">
          <span className="gz-micro-label">Your case totals</span>
          <div className="cb-ratio-row">
            <strong className="cb-ratio-num">
              {loading ? "—" : `${myResolved}/${myTotal}`}
            </strong>
            <span className="cb-ratio-pct">
              {loading ? "—" : `${resolvedPct}% closed`}
            </span>
          </div>

          <div
            className="cb-seg-bar"
            role="img"
            aria-label={`${resolvedPct}% resolved, ${activePct}% in progress, ${pendingPct}% pending`}
          >
            {myResolved > 0 && (
              <span className="cb-seg cb-seg-resolved" style={{ width: `${resolvedPct}%` }} />
            )}
            {myInProgress > 0 && (
              <span className="cb-seg cb-seg-active" style={{ width: `${activePct}%` }} />
            )}
            {myPending > 0 && (
              <span className="cb-seg cb-seg-pending" style={{ width: `${pendingPct}%` }} />
            )}
          </div>

          <dl className="cb-kv">
            <div>
              <dt><span className="cb-dot cb-dot-pending" /> Pending review</dt>
              <dd>{loading ? "—" : myPending}</dd>
            </div>
            <div>
              <dt><span className="cb-dot cb-dot-active" /> In progress</dt>
              <dd>{loading ? "—" : myInProgress}</dd>
            </div>
            <div>
              <dt><span className="cb-dot cb-dot-resolved" /> Resolved</dt>
              <dd>{loading ? "—" : myResolved}</dd>
            </div>
            <div className="cb-kv-separate">
              <dt>City-wide register</dt>
              <dd>{loading ? "—" : stats.communityTotal ?? "—"}</dd>
            </div>
          </dl>
        </section>

        <section className="cb-rail-block">
          <span className="gz-micro-label">Action queue</span>
          <nav className="cb-queue-nav" aria-label="Citizen shortcuts">
            <Link href="/notifications" className="cb-queue-item">
              <span>
                <strong>Notifications</strong>
                <small>Department remarks & alerts</small>
              </span>
              <span className={`cb-queue-badge ${(stats.unreadNotifications ?? 0) === 0 ? "is-zero" : ""}`}>
                {stats.unreadNotifications ?? 0} unread
              </span>
            </Link>
            <Link href="/polls" className="cb-queue-item">
              <span>
                <strong>Community polls</strong>
                <small>Ward budgets & priorities</small>
              </span>
              <span className={`cb-queue-badge ${(stats.activePolls ?? 0) === 0 ? "is-zero" : ""}`}>
                {stats.activePolls ?? 0} open
              </span>
            </Link>
            <Link href="/issues" className="cb-queue-item">
              <span>
                <strong>Public register</strong>
                <small>City-wide reported issues</small>
              </span>
              <ArrowRight size={14} />
            </Link>
            <Link href="/profile" className="cb-queue-item">
              <span>
                <strong>Account & ward</strong>
                <small>Contact info & password</small>
              </span>
              <ArrowRight size={14} />
            </Link>
          </nav>
        </section>
      </aside>
    </div>
  );
}

export default function CitizenDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["citizen", "admin"]}>
      <CitizenDashboardContent />
    </ProtectedRoute>
  );
}
