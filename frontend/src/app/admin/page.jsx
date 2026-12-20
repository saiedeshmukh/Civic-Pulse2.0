"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge } from "@/components/StatusBadge";
import { ErrorBanner, EmptyState } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import { AnimatedBarList } from "@/components/Charts";

function AdminDashboardContent() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/dashboard/admin");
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
  const recentIssues = useMemo(() => data?.recentIssues || [], [data]);
  const openCount = Math.max(0, (stats.totalIssues ?? 0) - (stats.resolvedIssues ?? 0));

  const filteredIssues = useMemo(() => {
    if (tab === "pending") return recentIssues.filter((i) => i.status === "Pending");
    if (tab === "unassigned") return recentIssues.filter((i) => !i.assignedDepartment);
    if (tab === "active") {
      return recentIssues.filter((i) =>
        ["Under Review", "Assigned", "In Progress"].includes(i.status)
      );
    }
    if (tab === "resolved") return recentIssues.filter((i) => i.status === "Resolved");
    return recentIssues;
  }, [recentIssues, tab]);

  return (
    <div className="cb-admin-wrap">
      {/* SINGLE-ROW COMMAND HEADER + INLINE NAV */}
      <header className="cb-command-bar">
        <div className="cb-command-left">
          <div className="cb-command-title-row">
            <span className="cb-eyebrow">Administration</span>
            <h1 className="cb-title">Operations console</h1>
          </div>
          <nav className="cb-inline-subnav" aria-label="Admin sections">
            <Link href="/admin/issues">Issues <span>{stats.totalIssues ?? 0}</span></Link>
            <Link href="/admin/departments">Departments <span>{stats.departmentCount ?? 0}</span></Link>
            <Link href="/admin/users">Users <span>{stats.totalUsers ?? 0}</span></Link>
            <Link href="/admin/polls">Polls <span>{stats.activePolls ?? 0}</span></Link>
            <Link href="/admin/notifications">Broadcasts</Link>
          </nav>
        </div>

        <div className="cb-head-actions">
          <Link href="/admin/issues" className="btn-primary">Manage queue</Link>
          <Link href="/admin/notifications" className="btn-outline">Broadcast</Link>
        </div>
      </header>

      <ErrorBanner message={error} onRetry={load} />

      {/* SPLIT TRIAGE DESK — Table & inline figures FIRST, telemetry rail on right */}
      <div className="cb-shell cb-shell-admin">
        <div className="cb-main">
          {/* Inline typographic readout (NO 5-card box wall!) */}
          <div className="cb-inline-readout" aria-label="City-wide live figures">
            <div>
              <span>Total</span>
              <strong>{loading ? "—" : stats.totalIssues ?? 0}</strong>
            </div>
            <div>
              <span>Pending</span>
              <strong>{loading ? "—" : stats.pendingIssues ?? 0}</strong>
            </div>
            <div>
              <span>Active</span>
              <strong>{loading ? "—" : stats.inProgressIssues ?? 0}</strong>
            </div>
            <div>
              <span>Resolved</span>
              <strong>{loading ? "—" : stats.resolvedIssues ?? 0}</strong>
            </div>
            <div>
              <span>Rate</span>
              <strong>{loading ? "—" : `${stats.resolutionRate ?? 0}%`}</strong>
            </div>
          </div>

          <section className="cb-ledger">
            <div className="cb-ledger-head">
              <div className="cb-tabs" role="tablist" aria-label="Filter recent intake">
                {[
                  { key: "all", label: "All intake", count: recentIssues.length },
                  {
                    key: "unassigned",
                    label: "Unassigned",
                    count: recentIssues.filter((i) => !i.assignedDepartment).length
                  },
                  {
                    key: "pending",
                    label: "Pending",
                    count: recentIssues.filter((i) => i.status === "Pending").length
                  },
                  {
                    key: "active",
                    label: "Active",
                    count: recentIssues.filter((i) =>
                      ["Under Review", "Assigned", "In Progress"].includes(i.status)
                    ).length
                  },
                  {
                    key: "resolved",
                    label: "Resolved",
                    count: recentIssues.filter((i) => i.status === "Resolved").length
                  }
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
              <Link href="/admin/issues" className="cb-more-link">
                Full queue <ArrowRight size={13} />
              </Link>
            </div>

            {loading ? (
              <SkeletonList rows={5} />
            ) : filteredIssues.length === 0 ? (
              <EmptyState
                title="No matching intake records"
                message="Switch tabs or open the full assignment queue to inspect older complaints."
              />
            ) : (
              <div className="gz-table-wrap">
                <table className="gz-table gz-table-admin">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th className="gz-col-issue">Issue & category</th>
                      <th>Reporter</th>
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
                        <td data-label="Issue">
                          <Link
                            href={`/issues/${issue.trackingId}`}
                            className="gz-row-title"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {issue.title}
                          </Link>
                          <span className="gz-row-sub">{issue.category}</span>
                        </td>
                        <td data-label="Reporter" className="gz-row-dept">
                          {issue.reportedBy?.name || "—"}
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
          </section>
        </div>

        {/* RIGHT TELEMETRY & DIRECTORY RAIL */}
        <aside className="cb-rail" aria-label="Analytics and directory summary">
          <section className="cb-rail-block">
            <div className="cb-rail-head">
              <span className="gz-micro-label">By status</span>
              <span className="cb-rail-meta">{openCount} open</span>
            </div>
            <AnimatedBarList
              items={data?.statusBreakdown || []}
              labelKey="status"
              valueKey="count"
              colorByStatus
            />
          </section>

          <section className="cb-rail-block">
            <div className="cb-rail-head">
              <span className="gz-micro-label">By category</span>
              <span className="cb-rail-meta">{stats.totalIssues ?? 0} total</span>
            </div>
            <AnimatedBarList
              items={data?.categoryBreakdown || []}
              labelKey="category"
              valueKey="count"
            />
          </section>

          <section className="cb-rail-block">
            <span className="gz-micro-label">Directory</span>
            <dl className="cb-kv">
              <div>
                <dt><Link href="/admin/departments" className="cb-kv-link">Departments</Link></dt>
                <dd>{loading ? "—" : stats.departmentCount ?? 0}</dd>
              </div>
              <div>
                <dt><Link href="/admin/users" className="cb-kv-link">Registered users</Link></dt>
                <dd>{loading ? "—" : stats.totalUsers ?? 0}</dd>
              </div>
              <div>
                <dt>Citizens</dt>
                <dd>{loading ? "—" : stats.citizenCount ?? 0}</dd>
              </div>
              <div>
                <dt>Department staff</dt>
                <dd>{loading ? "—" : stats.departmentUserCount ?? 0}</dd>
              </div>
              <div>
                <dt><Link href="/admin/polls" className="cb-kv-link">Active polls</Link></dt>
                <dd>{loading ? "—" : stats.activePolls ?? 0}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
