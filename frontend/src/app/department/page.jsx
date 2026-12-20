"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";

const LIFECYCLE = ["Pending", "Under Review", "Assigned", "In Progress", "Resolved"];

function getStageIndex(status) {
  const idx = LIFECYCLE.indexOf(status);
  return idx === -1 ? 0 : idx;
}

const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 };

function DepartmentDashboardContent() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/dashboard/department");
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
  const total = stats.total ?? 0;
  const assigned = stats.assigned ?? 0;
  const inProgress = stats.inProgress ?? 0;
  const resolved = stats.resolved ?? 0;
  const donePct = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const activePct = total > 0 ? Math.round((inProgress / total) * 100) : 0;
  const assignedPct = total > 0 ? Math.round((assigned / total) * 100) : 0;

  const recentIssues = useMemo(() => data?.recentIssues || [], [data]);

  const priorityTicket = useMemo(() => {
    const open = recentIssues.filter((i) => i.status !== "Resolved" && i.status !== "Rejected");
    if (!open.length) return null;
    return [...open].sort(
      (a, b) => (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9)
    )[0];
  }, [recentIssues]);

  const filteredIssues = useMemo(() => {
    if (tab === "assigned") return recentIssues.filter((i) => i.status === "Assigned");
    if (tab === "in-progress") return recentIssues.filter((i) => i.status === "In Progress");
    if (tab === "resolved") return recentIssues.filter((i) => i.status === "Resolved");
    return recentIssues;
  }, [recentIssues, tab]);

  const stageIdx = priorityTicket ? getStageIndex(priorityTicket.status) : 0;

  return (
    <div className="cb-shell">
      <div className="cb-main">
        <header className="cb-head">
          <div>
            <span className="cb-eyebrow">
              Department dispatch{data?.department?.code ? ` · ${data.department.code}` : ""}
            </span>
            <h1 className="cb-title">
              {data?.department?.name || "Department portal"}
            </h1>
          </div>
          <div className="cb-head-actions">
            <Link href="/department/issues" className="btn-primary">
              Open queue
            </Link>
            <Link href="/notifications" className="btn-outline">
              Alerts ({stats.unreadNotifications ?? 0})
            </Link>
          </div>
        </header>

        <ErrorBanner message={error} onRetry={load} />

        {/* PRIORITY FOCUS TICKET */}
        {!loading && priorityTicket && (
          <section className="cb-spotlight" aria-label="Highest priority assigned complaint">
            <div className="cb-spotlight-top">
              <span className="cb-spotlight-label">Next priority dispatch</span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <PriorityBadge priority={priorityTicket.priority} />
                <span className="tracking-code">{priorityTicket.trackingId}</span>
              </div>
            </div>

            <div className="cb-spotlight-body">
              <div className="cb-spotlight-copy">
                <h2>{priorityTicket.title}</h2>
                <p>
                  {priorityTicket.location} · Reported by {priorityTicket.reportedBy?.name || "Citizen"} · Updated {formatDate(priorityTicket.updatedAt)}
                </p>
              </div>
              <Link
                href={`/issues/${priorityTicket.trackingId}`}
                className="btn-outline btn-sm"
              >
                Open & update <ArrowRight size={13} />
              </Link>
            </div>

            <ol className="cb-stage-track" aria-label={`Status: ${priorityTicket.status}`}>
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

        {/* ASSIGNED QUEUE LEDGER */}
        <section className="cb-ledger">
          <div className="cb-ledger-head">
            <div className="cb-tabs" role="tablist" aria-label="Filter assigned queue">
              {[
                { key: "all", label: "All assigned", count: recentIssues.length },
                { key: "assigned", label: "Assigned", count: recentIssues.filter((i) => i.status === "Assigned").length },
                { key: "in-progress", label: "In progress", count: recentIssues.filter((i) => i.status === "In Progress").length },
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
            <Link href="/department/issues" className="cb-more-link">
              Full queue <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <SkeletonList rows={4} />
          ) : filteredIssues.length === 0 ? (
            <EmptyState
              title="No issues in this view"
              message="Complaints routed to your department will appear here."
            />
          ) : (
            <div className="gz-table-wrap">
              <table className="gz-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Issue & location</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th className="gz-col-right">Updated</th>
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
                      <td data-label="Issue">
                        <Link
                          href={`/issues/${issue.trackingId}`}
                          className="gz-row-title"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {issue.title}
                        </Link>
                        <span className="gz-row-sub">{issue.location}</span>
                      </td>
                      <td data-label="Priority">
                        <PriorityBadge priority={issue.priority} />
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td data-label="Updated" className="gz-col-right gz-row-date">
                        {formatDate(issue.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* RIGHT SHIFT SUMMARY RAIL */}
      <aside className="cb-rail" aria-label="Department shift summary">
        <section className="cb-rail-block">
          <span className="gz-micro-label">Completion ratio</span>
          <div className="cb-ratio-row">
            <strong className="cb-ratio-num">{loading ? "—" : `${resolved}/${total}`}</strong>
            <span className="cb-ratio-pct">{loading ? "—" : `${donePct}% done`}</span>
          </div>

          <div className="cb-seg-bar" role="img" aria-label={`${donePct}% completed`}>
            {resolved > 0 && (
              <span className="cb-seg cb-seg-resolved" style={{ width: `${donePct}%` }} />
            )}
            {inProgress > 0 && (
              <span className="cb-seg cb-seg-active" style={{ width: `${activePct}%` }} />
            )}
            {assigned > 0 && (
              <span className="cb-seg cb-seg-pending" style={{ width: `${assignedPct}%` }} />
            )}
          </div>

          <dl className="cb-kv">
            <div>
              <dt><span className="cb-dot cb-dot-pending" /> Assigned</dt>
              <dd>{loading ? "—" : assigned}</dd>
            </div>
            <div>
              <dt><span className="cb-dot cb-dot-active" /> In progress</dt>
              <dd>{loading ? "—" : inProgress}</dd>
            </div>
            <div>
              <dt><span className="cb-dot cb-dot-resolved" /> Resolved</dt>
              <dd>{loading ? "—" : resolved}</dd>
            </div>
          </dl>
        </section>

        <section className="cb-rail-block">
          <span className="gz-micro-label">Operations</span>
          <nav className="cb-queue-nav" aria-label="Department shortcuts">
            <Link href="/department/issues" className="cb-queue-item">
              <span>
                <strong>Update queue</strong>
                <small>Change status & post remarks</small>
              </span>
              <ArrowRight size={14} />
            </Link>
            <Link href="/notifications" className="cb-queue-item">
              <span>
                <strong>Assignment alerts</strong>
                <small>New dispatches & updates</small>
              </span>
              <span className="cb-queue-badge">{stats.unreadNotifications ?? 0} unread</span>
            </Link>
            <Link href="/issues" className="cb-queue-item">
              <span>
                <strong>Public board</strong>
                <small>City-wide issue register</small>
              </span>
              <ArrowRight size={14} />
            </Link>
          </nav>
        </section>
      </aside>
    </div>
  );
}

export default function DepartmentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["department", "admin"]}>
      <DepartmentDashboardContent />
    </ProtectedRoute>
  );
}
