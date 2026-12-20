"use client";

import { useCallback, useEffect, useState } from "react";
import { Send } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { formatDateTime } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ErrorBanner, EmptyState } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";

function AdminNotificationsContent() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [myNotifs, setMyNotifs] = useState([]);
  const [form, setForm] = useState({
    userId: "",
    type: "SYSTEM",
    title: "",
    message: ""
  });
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [uRes, nRes] = await Promise.all([
        api.get("/users", { params: { limit: 100 } }),
        api.get("/notifications", { params: { limit: 20 } })
      ]);
      setUsers(uRes.data || []);
      setMyNotifs(nRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSend = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post("/notifications", form);
      toast.success("Notification delivered successfully.");
      setForm({ userId: "", type: "SYSTEM", title: "", message: "" });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notification management</h1>
          <p className="page-subtitle">
            Send targeted alerts to citizens or department officers and review recent system notices.
          </p>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      <div className="split-grid">
        <form className="card form-stack" onSubmit={handleSend}>
          <h2 className="card-title">Send notification</h2>

          <div className="field">
            <label htmlFor="n-user">Recipient</label>
            <select
              id="n-user"
              value={form.userId}
              onChange={(e) => setForm((p) => ({ ...p, userId: e.target.value }))}
              required
            >
              <option value="">Select user...</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} — {u.email} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="n-type">Type</label>
            <select
              id="n-type"
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
            >
              <option value="SYSTEM">System Notice</option>
              <option value="STATUS_UPDATED">Status Update</option>
              <option value="ISSUE_ASSIGNED">Assignment Alert</option>
              <option value="POLL_CREATED">Poll Reminder</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="n-title">Title</label>
            <input
              id="n-title"
              placeholder="e.g. Scheduled water maintenance"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="n-msg">Message</label>
            <textarea
              id="n-msg"
              placeholder="Write a clear, concise update..."
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={sending}>
            <Send size={15} />
            <span>{sending ? "Sending..." : "Send Notification"}</span>
          </button>
        </form>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Admin inbox</h2>
          </div>
          {loading ? (
            <SkeletonList rows={4} />
          ) : myNotifs.length === 0 ? (
            <EmptyState title="No notifications" message="New alerts will appear here." />
          ) : (
            <div className="row-list">
              {myNotifs.map((n) => (
                <div key={n._id} className={`row-item ${!n.read ? "unread" : ""}`}>
                  <div style={{ minWidth: 0, flex: 1, overflowWrap: "break-word" }}>
                    <strong>{n.title}</strong>
                    <p style={{ fontSize: 13, color: "var(--ivory-soft)", marginTop: 3 }}>
                      {n.message}
                    </p>
                    <span className="notif-time">{formatDateTime(n.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminNotificationsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminNotificationsContent />
    </ProtectedRoute>
  );
}
