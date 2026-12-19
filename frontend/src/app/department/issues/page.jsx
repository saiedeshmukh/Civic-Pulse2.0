"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import {
  ALLOWED_STATUS_TRANSITIONS,
  ISSUE_STATUSES,
  formatDate
} from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import Pagination from "@/components/Pagination";

function DepartmentIssuesContent() {
  const toast = useToast();
  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: "", status: "All", page: 1 });
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/issues/assigned", {
        params: { ...filters, limit: 12 }
      });
      setIssues(res.data || []);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (issue, nextStatus) => {
    setBusyId(issue._id);
    const note = notes[issue._id] || "";
    try {
      const res = await api.put(`/issues/${issue._id}/status`, {
        status: nextStatus,
        note,
        resolutionNote: nextStatus === "Resolved" ? note : undefined
      });
      toast.success(res.message);
      setNotes((prev) => ({ ...prev, [issue._id]: "" }));
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Assigned issues</h1>
          <p className="page-subtitle">
            Update work progress and mark complaints resolved. Citizens are notified
            automatically on every update.
          </p>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search tracking ID, title, or location..."
          value={filters.search}
          onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
        >
          <option value="All">All statuses</option>
          {ISSUE_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <div className="card"><SkeletonList rows={4} /></div>
      ) : issues.length === 0 ? (
        <EmptyState title="No assigned issues" message="No issues match your current filters." />
      ) : (
        <>
          <div className="form-stack">
            {issues.map((issue) => {
              const transitions = ALLOWED_STATUS_TRANSITIONS[issue.status] || [];
              return (
                <div key={issue._id} className="card form-stack" style={{ gap: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                    <div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <span className="tracking-code">{issue.trackingId}</span>
                        <StatusBadge status={issue.status} />
                        <PriorityBadge priority={issue.priority} />
                      </div>
                      <h3 className="card-title" style={{ marginTop: 8 }}>
                        <Link href={`/issues/${issue.trackingId}`} className="link-accent" style={{ fontSize: "inherit" }}>
                          {issue.title}
                        </Link>
                      </h3>
                      <p style={{ fontSize: 13, color: "var(--ivory-muted)", marginTop: 2 }}>
                        {issue.location} · {issue.ward || "—"} · Reported by {issue.reportedBy?.name || "Citizen"} · {formatDate(issue.createdAt)}
                      </p>
                    </div>
                    <Link href={`/issues/${issue.trackingId}`} className="btn-outline btn-sm">
                      View timeline
                    </Link>
                  </div>

                  <p style={{ fontSize: 14, color: "var(--ivory-soft)", lineHeight: 1.55 }}>
                    {issue.description}
                  </p>

                  {transitions.length > 0 && (
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                      <input
                        type="text"
                        placeholder="Add progress or resolution remark..."
                        value={notes[issue._id] || ""}
                        onChange={(e) => setNotes((p) => ({ ...p, [issue._id]: e.target.value }))}
                        style={{
                          flex: 1,
                          minWidth: 220,
                          padding: "9px 14px",
                          borderRadius: 999,
                          border: "1px solid var(--border-strong)",
                          background: "var(--bg-obsidian)",
                          fontSize: 13.5
                        }}
                      />
                      {transitions.map((next) => (
                        <button
                          key={next}
                          type="button"
                          disabled={busyId === issue._id}
                          className={next === "Resolved" ? "btn-primary btn-sm" : "btn-outline btn-sm"}
                          onClick={() => updateStatus(issue, next)}
                        >
                          Mark {next}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
          />
        </>
      )}
    </div>
  );
}

export default function DepartmentIssuesPage() {
  return (
    <ProtectedRoute allowedRoles={["department", "admin"]}>
      <DepartmentIssuesContent />
    </ProtectedRoute>
  );
}
