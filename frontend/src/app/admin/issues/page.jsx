"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { ISSUE_CATEGORIES, ISSUE_STATUSES, formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import ConfirmModal from "@/components/ConfirmModal";
import Pagination from "@/components/Pagination";

function AdminIssuesContent() {
  const toast = useToast();
  const [issues, setIssues] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: "", category: "All", status: "All", page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [issueRes, deptRes] = await Promise.all([
        api.get("/issues", { params: { ...filters, limit: 15 } }),
        api.get("/departments", { auth: false })
      ]);
      setIssues(issueRes.data || []);
      setPagination(issueRes.pagination || { page: 1, pages: 1, total: 0 });
      setDepartments(deptRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAssign = async (issueId, departmentId) => {
    if (!departmentId) return;
    try {
      const res = await api.put(`/issues/${issueId}/assign`, { departmentId });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleStatusChange = async (issueId, status) => {
    try {
      const res = await api.put(`/issues/${issueId}/status`, { status });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/issues/${deleteTarget._id}`);
      toast.success(`Deleted ${deleteTarget.trackingId}.`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Issue management</h1>
          <p className="page-subtitle">
            Assign departments, update statuses, and remove duplicate or invalid reports.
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
          value={filters.category}
          onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value, page: 1 }))}
        >
          <option value="All">All categories</option>
          {ISSUE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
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
        <div className="card"><SkeletonList rows={5} /></div>
      ) : issues.length === 0 ? (
        <EmptyState title="No issues found" message="Try clearing your search or filters." />
      ) : (
        <>
          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Issue</th>
                    <th>Priority</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Filed</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((issue) => (
                    <tr key={issue._id}>
                      <td><span className="tracking-code">{issue.trackingId}</span></td>
                      <td>
                        <Link href={`/issues/${issue.trackingId}`} className="link-accent">
                          {issue.title}
                        </Link>
                        <div style={{ fontSize: 12, color: "var(--ivory-muted)" }}>
                          {issue.category} · {issue.reportedBy?.name || "—"}
                        </div>
                      </td>
                      <td><PriorityBadge priority={issue.priority} /></td>
                      <td>
                        <select
                          value={issue.assignedDepartment?._id || ""}
                          onChange={(e) => handleAssign(issue._id, e.target.value)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 10,
                            border: "1px solid var(--border-strong)",
                            background: "var(--bg-obsidian)",
                            fontSize: 12.5
                          }}
                        >
                          <option value="">Unassigned</option>
                          {departments.map((d) => (
                            <option key={d._id} value={d._id}>{d.name}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                          <StatusBadge status={issue.status} />
                          <select
                            value={issue.status}
                            onChange={(e) => handleStatusChange(issue._id, e.target.value)}
                            style={{
                              padding: "4px 8px",
                              borderRadius: 8,
                              border: "1px solid var(--border-strong)",
                              background: "var(--bg-obsidian)",
                              fontSize: 11.5
                            }}
                          >
                            {ISSUE_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td>{formatDate(issue.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <Link href={`/issues/${issue.trackingId}`} className="btn-outline btn-sm">
                            Open
                          </Link>
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => setDeleteTarget(issue)}
                            aria-label="Delete issue"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
          />
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete issue report"
        message={`Permanently delete ${deleteTarget?.trackingId} ("${deleteTarget?.title}")? This cannot be undone.`}
        confirmLabel="Delete permanently"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function AdminIssuesPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminIssuesContent />
    </ProtectedRoute>
  );
}
