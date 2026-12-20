"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonStats, SkeletonList } from "@/components/Skeletons";
import { DonutMetric } from "@/components/Charts";

function DepartmentDashboardContent() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {data?.department?.name || "Department portal"}
          </h1>
          <p className="page-subtitle">
            {data?.department?.description ||
              "Review assigned complaints, post progress remarks, and mark work completed."}
          </p>
        </div>
        <Link href="/department/issues" className="btn-primary">
          Open Assigned Issues
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <SkeletonStats count={4} />
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total assigned</span>
            <strong className="stat-value">{stats.total ?? 0}</strong>
            <span className="stat-meta">{data?.department?.code || "—"}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Awaiting start</span>
            <strong className="stat-value">{stats.assigned ?? 0}</strong>
            <span className="stat-meta">Status: Assigned</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">In progress</span>
            <strong className="stat-value">{stats.inProgress ?? 0}</strong>
            <span className="stat-meta">Active fieldwork</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Resolved</span>
            <strong className="stat-value">{stats.resolved ?? 0}</strong>
            <span className="stat-meta">{stats.unreadNotifications ?? 0} unread alerts</span>
          </div>
        </div>
      )}

      <div className="split-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent assigned issues</h2>
            <Link href="/department/issues" className="link-accent">View all</Link>
          </div>

          {loading ? (
            <SkeletonList rows={4} />
          ) : !data?.recentIssues?.length ? (
            <EmptyState
              title="No assigned issues"
              message="Issues assigned to your department will appear here."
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
                      {issue.location} · {issue.reportedBy?.name || "Citizen"} · {formatDate(issue.updatedAt)}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <PriorityBadge priority={issue.priority} />
                    <StatusBadge status={issue.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card form-stack">
          <h2 className="card-title">Completion rate</h2>
          <DonutMetric
            value={stats.resolved || 0}
            total={stats.total || 0}
            label="Completed"
            sublabel={`${stats.resolved ?? 0} of ${stats.total ?? 0} assigned issues resolved`}
          />
          <Link href="/department/issues" className="btn-outline btn-block">
            Manage queue
          </Link>
        </div>
      </div>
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
