"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ThumbsUp } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  ALLOWED_STATUS_TRANSITIONS,
  formatDateTime,
  resolveImageUrl
} from "@/lib/constants";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";
import LifecycleStepper from "@/components/LifecycleStepper";
import { LoadingState, ErrorBanner } from "@/components/States";

export default function IssueDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const { user, isAuthenticated } = useAuth();
  const [issue, setIssue] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [nextStatus, setNextStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [busy, setBusy] = useState(false);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/issues/${id}`, { auth: false });
      setIssue(res.data);
      setSelectedDept(res.data.assignedDepartment?._id || "");
      const transitions = ALLOWED_STATUS_TRANSITIONS[res.data.status] || [];
      setNextStatus(transitions[0] || res.data.status);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  useEffect(() => {
    if (user?.role === "admin") {
      api
        .get("/departments", { auth: false })
        .then((r) => setDepartments(r.data || []))
        .catch(() => {});
    }
  }, [user]);

  const handleSupport = async () => {
    if (!isAuthenticated) {
      toast.error("Please sign in to support an issue.");
      return;
    }
    setBusy(true);
    try {
      const res = await api.post(`/issues/${issue._id}/support`);
      setIssue(res.data);
      toast.success(res.supported ? "Support added to this issue." : "Support removed.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedDept) return;
    setBusy(true);
    try {
      const res = await api.put(`/issues/${issue._id}/assign`, {
        departmentId: selectedDept
      });
      setIssue(res.data);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.put(`/issues/${issue._id}/status`, {
        status: nextStatus,
        note: statusNote,
        resolutionNote: nextStatus === "Resolved" ? statusNote : undefined
      });
      setIssue(res.data);
      setStatusNote("");
      const transitions = ALLOWED_STATUS_TRANSITIONS[res.data.status] || [];
      setNextStatus(transitions[0] || res.data.status);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading issue tracking..." />;
  if (!issue) {
    return (
      <div className="page-stack">
        <ErrorBanner message={error || "Issue not found."} />
        <Link href="/issues" className="btn-outline" style={{ width: "fit-content" }}>
          <ArrowLeft size={15} /> Back to issues
        </Link>
      </div>
    );
  }

  const isSupported =
    user && Array.isArray(issue.supporters)
      ? issue.supporters.some((s) => String(s) === String(user._id))
      : false;

  const canManageStatus =
    user?.role === "admin" ||
    (user?.role === "department" &&
      String(user.department?._id || user.department || "") ===
        String(issue.assignedDepartment?._id || ""));

  const validNextStatuses = ALLOWED_STATUS_TRANSITIONS[issue.status] || [];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <Link
            href="/issues"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
              color: "var(--ivory-muted)",
              marginBottom: 10
            }}
          >
            <ArrowLeft size={14} /> Back to public board
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span className="tracking-code">{issue.trackingId}</span>
            <StatusBadge status={issue.status} />
            <PriorityBadge priority={issue.priority} />
          </div>
          <h1 className="page-title" style={{ marginTop: 10 }}>{issue.title}</h1>
        </div>

        <button
          type="button"
          className={isSupported ? "btn-primary" : "btn-outline"}
          onClick={handleSupport}
          disabled={busy}
        >
          <ThumbsUp size={15} />
          <span>{isSupported ? "Supported" : "Support"} ({issue.upvotes || 0})</span>
        </button>
      </div>

      {/* Interactive 5-Stage Lifecycle Stepper */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Resolution lifecycle</h2>
          <span className="field-hint">
            Last updated {formatDateTime(issue.updatedAt)}
          </span>
        </div>
        <LifecycleStepper status={issue.status} statusHistory={issue.statusHistory} />
      </div>

      <div className="split-grid">
        <div className="page-stack">
          <div className="card form-stack">
            {issue.imageUrl && (
              <Image
                src={resolveImageUrl(issue.imageUrl)}
                alt={issue.title}
                width={800}
                height={360}
                unoptimized
                className="detail-image"
              />
            )}
            <h2 className="card-title">Complaint details</h2>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: "var(--ivory-soft)" }}>
              {issue.description}
            </p>

            {issue.resolutionNote && (
              <div className="alert alert-success">
                <span>
                  <strong>Resolution remark:</strong> {issue.resolutionNote}
                </span>
              </div>
            )}

            <div className="meta-kv" style={{ paddingTop: 14, borderTop: "1px solid var(--border)" }}>
              <div>
                <span>Category</span>
                <strong>{issue.category}</strong>
              </div>
              <div>
                <span>Location</span>
                <strong>{issue.location}</strong>
              </div>
              <div>
                <span>Ward</span>
                <strong>{issue.ward || "—"}</strong>
              </div>
              <div>
                <span>Reported by</span>
                <strong>{issue.reportedBy?.name || "Citizen"}</strong>
              </div>
              <div>
                <span>Assigned department</span>
                <strong>
                  {issue.assignedDepartment
                    ? `${issue.assignedDepartment.name} (${issue.assignedDepartment.code})`
                    : "Unassigned"}
                </strong>
              </div>
              <div>
                <span>Submitted on</span>
                <strong>{formatDateTime(issue.createdAt)}</strong>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Status history</h2>
            </div>
            <div className="timeline">
              {(issue.statusHistory || []).map((entry, idx) => (
                <div key={idx} className="timeline-item">
                  <span className="timeline-dot" />
                  <div className="timeline-body">
                    <div className="timeline-head">
                      <StatusBadge status={entry.status} />
                      <span style={{ fontSize: 12, color: "var(--ivory-muted)" }}>
                        {formatDateTime(entry.changedAt)}
                      </span>
                    </div>
                    <p style={{ fontSize: 13.5, color: "var(--ivory-soft)" }}>
                      {entry.note || `Updated to ${entry.status}.`}
                    </p>
                    {entry.changedBy?.name && (
                      <span style={{ fontSize: 11.5, color: "var(--ivory-muted)" }}>
                        Updated by {entry.changedBy.name} ({entry.changedBy.role})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="page-stack">
          {user?.role === "admin" && (
            <div className="card form-stack">
              <h2 className="card-title">Assign department</h2>
              <div className="field">
                <label htmlFor="dept-select">Responsible department</label>
                <select
                  id="dept-select"
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                >
                  <option value="">Select department...</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={handleAssign}
                disabled={busy || !selectedDept}
              >
                Assign Department
              </button>
            </div>
          )}

          {canManageStatus && validNextStatuses.length > 0 && (
            <form className="card form-stack" onSubmit={handleStatusUpdate}>
              <h2 className="card-title">Update status</h2>
              <div className="field">
                <label htmlFor="status-select">Next stage</label>
                <select
                  id="status-select"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  {validNextStatuses.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="status-note">
                  {nextStatus === "Resolved" ? "Resolution remark" : "Progress remark"}
                </label>
                <textarea
                  id="status-note"
                  placeholder="Add an update visible to the citizen..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? "Updating..." : `Update to ${nextStatus}`}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
