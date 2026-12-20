"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCheck, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { LoadingState, EmptyState, ErrorBanner } from "@/components/States";

function NotificationsContent() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/notifications", {
        params: { unreadOnly: unreadOnly ? "true" : "" }
      });
      setItems(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            {unreadCount} unread {unreadCount === 1 ? "update" : "updates"} on your
            reports and polls.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className={`chip ${!unreadOnly ? "active" : ""}`}
            onClick={() => setUnreadOnly(false)}
          >
            All
          </button>
          <button
            type="button"
            className={`chip ${unreadOnly ? "active" : ""}`}
            onClick={() => setUnreadOnly(true)}
          >
            Unread ({unreadCount})
          </button>
          {unreadCount > 0 && (
            <button type="button" className="btn-outline btn-sm" onClick={markAllRead}>
              <CheckCheck size={14} /> Mark all read
            </button>
          )}
        </div>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <LoadingState label="Loading notifications..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          message={unreadOnly ? "No unread notifications right now." : "Notifications will appear here when issues are updated."}
        />
      ) : (
        <div className="card">
          <div className="row-list">
            {items.map((n) => (
              <div key={n._id} className={`row-item ${!n.read ? "unread" : ""}`}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <strong>{n.title}</strong>
                    {!n.read && <span className="badge badge-status-in-progress">New</span>}
                  </div>
                  <p style={{ fontSize: 13.5, color: "var(--ivory-soft)" }}>{n.message}</p>
                  <div style={{ display: "flex", gap: 12, fontSize: 12, color: "var(--ivory-muted)", flexWrap: "wrap" }}>
                    <span>{formatDateTime(n.createdAt)}</span>
                    {n.issue?.trackingId && (
                      <Link href={`/issues/${n.issue.trackingId}`} className="link-accent" style={{ fontSize: 12 }}>
                        View {n.issue.trackingId}
                      </Link>
                    )}
                    {n.poll && (
                      <Link href="/polls" className="link-accent" style={{ fontSize: 12 }}>
                        View poll
                      </Link>
                    )}
                  </div>
                </div>

                <div className="table-actions">
                  {!n.read && (
                    <button
                      type="button"
                      className="btn-outline btn-sm"
                      onClick={() => markRead(n._id)}
                    >
                      <Check size={13} /> Read
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => remove(n._id)}
                    aria-label="Delete notification"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <ProtectedRoute>
      <NotificationsContent />
    </ProtectedRoute>
  );
}
