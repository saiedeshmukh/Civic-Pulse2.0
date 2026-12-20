"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonStats, SkeletonList } from "@/components/Skeletons";
import { DonutMetric } from "@/components/Charts";

function CitizenDashboardContent() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name?.split(" ")[0]}</h1>
          <p className="page-subtitle">
            {user?.ward ? `${user.ward} · ` : ""}Live overview of your reported
            complaints, resolution progress, and open polls.
          </p>
        </div>
        <Link href="/report" className="btn-primary">
          <Plus size={16} />
          <span>Report Issue</span>
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <SkeletonStats count={4} />
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total reported</span>
            <strong className="stat-value">{stats.myTotal ?? 0}</strong>
            <span className="stat-meta">{stats.communityTotal ?? 0} across city</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pending review</span>
            <strong className="stat-value">{stats.myPending ?? 0}</strong>
            <span className="stat-meta">Awaiting assignment</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Being addressed</span>
            <strong className="stat-value">{stats.myInProgress ?? 0}</strong>
            <span className="stat-meta">Assigned or in progress</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Resolved</span>
            <strong className="stat-value">{stats.myResolved ?? 0}</strong>
            <span className="stat-meta">{stats.unreadNotifications ?? 0} unread alerts</span>
          </div>
        </div>
      )}

      <div className="split-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent activity</h2>
            <Link href="/my-issues" className="link-accent">View all</Link>
          </div>
          {loading ? (
            <SkeletonList rows={4} />
          ) : !data?.recentIssues?.length ? (
            <EmptyState
              title="No complaints filed yet"
              message="Report a road, lighting, garbage, or water issue in your neighborhood."
              action={<Link href="/report" className="btn-primary btn-sm">Report issue</Link>}
            />
          ) : (
            <div className="row-list">
              {data.recentIssues.map((issue) => (
                <Link key={issue._id} href={`/issues/${issue.trackingId}`} className="row-item">
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <span className="tracking-code">{issue.trackingId}</span>
                      <strong style={{ overflowWrap: "break-word" }}>{issue.title}</strong>
                    </div>
                    <span style={{ fontSize: 12.5, color: "var(--ivory-muted)" }}>
                      {issue.category} · {issue.assignedDepartment?.name || "Awaiting assignment"} · {formatDate(issue.createdAt)}
                    </span>
                  </div>
                  <StatusBadge status={issue.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card form-stack">
          <h2 className="card-title">Your resolution rate</h2>
          <DonutMetric
            value={stats.myResolved || 0}
            total={stats.myTotal || 0}
            label="Resolved"
            sublabel={`${stats.myResolved ?? 0} of ${stats.myTotal ?? 0} complaints closed`}
          />
          <div className="form-stack" style={{ gap: 10, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
            <Link href="/polls" className="btn-outline btn-block">
              Community polls ({stats.activePolls ?? 0} active)
            </Link>
            <Link href="/notifications" className="btn-outline btn-block">
              Notifications ({stats.unreadNotifications ?? 0} unread)
            </Link>
          </div>
        </div>
      </div>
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
