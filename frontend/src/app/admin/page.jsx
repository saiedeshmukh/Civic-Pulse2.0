"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge } from "@/components/StatusBadge";
import { ErrorBanner } from "@/components/States";
import { SkeletonStats, SkeletonList } from "@/components/Skeletons";
import { AnimatedBarList, DonutMetric } from "@/components/Charts";

function AdminDashboardContent() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin command center</h1>
          <p className="page-subtitle">
            Live municipal metrics, complaint routing, and department performance.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/admin/issues" className="btn-primary">Manage Issues</Link>
          <Link href="/admin/notifications" className="btn-outline">Send Broadcast</Link>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <SkeletonStats count={5} />
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total issues</span>
            <strong className="stat-value">{stats.totalIssues ?? 0}</strong>
            <span className="stat-meta">{stats.pendingIssues ?? 0} pending review</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Active work</span>
            <strong className="stat-value">{stats.inProgressIssues ?? 0}</strong>
            <span className="stat-meta">Assigned or in progress</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Resolved</span>
            <strong className="stat-value">{stats.resolvedIssues ?? 0}</strong>
            <span className="stat-meta">{stats.resolutionRate ?? 0}% resolution rate</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Users</span>
            <strong className="stat-value">{stats.totalUsers ?? 0}</strong>
            <span className="stat-meta">
              {stats.citizenCount ?? 0} citizens · {stats.departmentUserCount ?? 0} staff
            </span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Departments</span>
            <strong className="stat-value">{stats.departmentCount ?? 0}</strong>
            <span className="stat-meta">{stats.activePolls ?? 0} open polls</span>
          </div>
        </div>
      )}

      <div className="grid-3">
        <div className="card form-stack">
          <h2 className="card-title">By category</h2>
          <AnimatedBarList
            items={data?.categoryBreakdown || []}
            labelKey="category"
            valueKey="count"
          />
        </div>

        <div className="card form-stack">
          <h2 className="card-title">By status</h2>
          <AnimatedBarList
            items={data?.statusBreakdown || []}
            labelKey="status"
            valueKey="count"
          />
        </div>

        <div className="card form-stack">
          <h2 className="card-title">Resolution rate</h2>
          <DonutMetric
            value={stats.resolvedIssues || 0}
            total={stats.totalIssues || 0}
            label="Closed"
            sublabel={`${stats.resolvedIssues ?? 0} of ${stats.totalIssues ?? 0} total reports`}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent submissions</h2>
          <Link href="/admin/issues" className="link-accent">Manage all</Link>
        </div>
        {loading ? (
          <SkeletonList rows={4} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Issue</th>
                  <th>Reporter</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentIssues || []).map((issue) => (
                  <tr key={issue._id}>
                    <td><span className="tracking-code">{issue.trackingId}</span></td>
                    <td>
                      <Link href={`/issues/${issue.trackingId}`} className="link-accent">
                        {issue.title}
                      </Link>
                    </td>
                    <td>{issue.reportedBy?.name || "—"}</td>
                    <td>{issue.assignedDepartment?.name || "Unassigned"}</td>
                    <td><StatusBadge status={issue.status} /></td>
                    <td>{formatDate(issue.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
