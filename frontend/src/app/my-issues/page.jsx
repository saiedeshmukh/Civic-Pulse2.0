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
          id="my-issues-search"
          name="search"
          type="text"
          aria-label="Search my complaints"
          placeholder="Search tracking ID, title, or location..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          id="my-issues-status"
          name="status"
          aria-label="Filter by status"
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
          <div className="card table-card">
            <div className="table-wrap">
              <table className="data-table responsive-table my-issues-table">
                <thead>
                  <tr>
                    <th className="col-id">Tracking ID</th>
                    <th className="col-issue">Issue</th>
                    <th className="col-category">Category</th>
                    <th className="col-department">Department</th>
                    <th className="col-priority">Priority</th>
                    <th className="col-status">Status</th>
                    <th className="col-date">Filed</th>
                    <th className="col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((issue) => (
                    <tr key={issue._id}>
                      <td className="col-id" data-label="Tracking ID">
                        <span className="tracking-code">{issue.trackingId}</span>
                      </td>
                      <td className="col-issue" data-label="Issue">
                        <Link
                          href={`/issues/${issue.trackingId}`}
                          className="link-accent table-issue-link"
                          title={issue.title}
                        >
                          {issue.title}
                        </Link>
                      </td>
                      <td className="col-category" data-label="Category">{issue.category}</td>
                      <td className="col-department" data-label="Department" title={issue.assignedDepartment?.name || "Unassigned"}>
                        {issue.assignedDepartment?.name || "Unassigned"}
                      </td>
                      <td className="col-priority" data-label="Priority">
                        <PriorityBadge priority={issue.priority} />
                      </td>
                      <td className="col-status" data-label="Status">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="col-date" data-label="Filed">{formatDate(issue.createdAt)}</td>
                      <td className="col-actions" data-label="Actions">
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
