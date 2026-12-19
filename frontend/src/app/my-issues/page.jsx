"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, Plus } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { ISSUE_STATUSES, formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import ConfirmModal from "@/components/ConfirmModal";
import Pagination from "@/components/Pagination";

function MyIssuesContent() {
  const toast = useToast();
  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/issues/my", {
        params: { search, status, page, limit: 10 }
      });
      setIssues(res.data || []);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/issues/${deleteTarget._id}`);
      toast.success(`Deleted report ${deleteTarget.trackingId}.`);
      setDeleteTarget(null);
      loadIssues();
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
          <h1 className="page-title">My complaints</h1>
          <p className="page-subtitle">Track the lifecycle of every report you have submitted.</p>
        </div>
        <Link href="/report" className="btn-primary">
          <Plus size={16} />
          <span>New Report</span>
        </Link>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search tracking ID, title, or location..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="All">All statuses</option>
          {ISSUE_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <ErrorBanner message={error} onRetry={loadIssues} />

      {loading ? (
        <div className="card"><SkeletonList rows={4} /></div>
      ) : issues.length === 0 ? (
        <EmptyState
          title="No complaints found"
          message="Submit your first civic report or clear your active filters."
          action={<Link href="/report" className="btn-primary btn-sm">Report an Issue</Link>}
        />
      ) : (
        <>
          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Issue</th>
                    <th>Category</th>
                    <th>Department</th>
                    <th>Priority</th>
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
                      </td>
                      <td>{issue.category}</td>
                      <td>{issue.assignedDepartment?.name || "Unassigned"}</td>
                      <td><PriorityBadge priority={issue.priority} /></td>
                      <td><StatusBadge status={issue.status} /></td>
                      <td>{formatDate(issue.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <Link href={`/issues/${issue.trackingId}`} className="btn-outline btn-sm">
                            Track
                          </Link>
                          {issue.status === "Pending" && (
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() => setDeleteTarget(issue)}
                              aria-label="Delete report"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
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
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete pending report"
        message={`Are you sure you want to permanently delete ${deleteTarget?.trackingId}?`}
        confirmLabel="Delete"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function MyIssuesPage() {
  return (
    <ProtectedRoute>
      <MyIssuesContent />
    </ProtectedRoute>
  );
}
