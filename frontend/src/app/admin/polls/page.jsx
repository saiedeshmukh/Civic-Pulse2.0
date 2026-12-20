"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import ConfirmModal from "@/components/ConfirmModal";

function AdminPollsContent() {
  const toast = useToast();
  const [polls, setPolls] = useState([]);
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [options, setOptions] = useState(["", ""]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/polls");
      setPolls(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleOptionChange = (idx, value) => {
    setOptions((prev) => prev.map((o, i) => (i === idx ? value : o)));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const cleaned = options.map((o) => o.trim()).filter(Boolean);
    if (cleaned.length < 2) {
      toast.error("Please provide at least 2 options.");
      return;
    }
    try {
      await api.post("/polls", { question, description, category, options: cleaned });
      setQuestion("");
      setDescription("");
      setCategory("General");
      setOptions(["", ""]);
      toast.success("Poll created and citizens notified.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleStatus = async (poll) => {
    try {
      await api.put(`/polls/${poll._id}`, {
        status: poll.status === "active" ? "closed" : "active"
      });
      toast.success("Poll status updated.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/polls/${deleteTarget._id}`);
      toast.success("Poll deleted.");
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
          <h1 className="page-title">Poll management</h1>
          <p className="page-subtitle">
            Create community polls, review live results, and open or close voting.
          </p>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      <div className="split-grid">
        <div className="page-stack">
          {loading ? (
            <div className="card"><SkeletonList rows={3} /></div>
          ) : polls.length === 0 ? (
            <EmptyState title="No polls created yet" message="Create your first community poll using the form." />
          ) : (
            <div className="form-stack">
              {polls.map((poll) => (
                <div key={poll._id} className="card form-stack">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <span className={`badge ${poll.status === "active" ? "badge-status-resolved" : "badge-status-pending"}`}>
                      {poll.status}
                    </span>
                    <div className="table-actions">
                      <button type="button" className="btn-outline btn-sm" onClick={() => toggleStatus(poll)}>
                        {poll.status === "active" ? "Close" : "Reopen"}
                      </button>
                      <button type="button" className="btn-danger btn-sm" onClick={() => setDeleteTarget(poll)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <h3 className="card-title">{poll.question}</h3>
                  <div className="form-stack" style={{ gap: 10 }}>
                    {poll.options.map((opt, idx) => (
                      <div key={idx} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13 }}>
                          <span style={{ color: "var(--ivory-soft)", minWidth: 0, overflowWrap: "break-word" }}>{opt.text}</span>
                          <strong style={{ whiteSpace: "nowrap", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{opt.voteCount} ({opt.percentage}%)</strong>
                        </div>
                        <div className="bar-track">
                          <div className="bar-fill animated-fill" style={{ width: `${opt.percentage}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <span className="field-hint">
                    {poll.totalVotes} votes · {poll.category} · Created {formatDate(poll.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <form className="card form-stack" onSubmit={handleCreate}>
          <h2 className="card-title">Create new poll</h2>

          <div className="field">
            <label htmlFor="p-q">Question</label>
            <input id="p-q" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. Should Ward 12 add evening bus shuttles?" required />
          </div>

          <div className="field">
            <label htmlFor="p-cat">Category</label>
            <input id="p-cat" value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="p-desc">Description (optional)</label>
            <textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="field">
            <label>Options</label>
            <div className="form-stack" style={{ gap: 8 }}>
              {options.map((opt, idx) => (
                <div key={idx} style={{ display: "flex", gap: 8 }}>
                  <input value={opt} onChange={(e) => handleOptionChange(idx, e.target.value)} placeholder={`Option ${idx + 1}`} required={idx < 2} />
                  {options.length > 2 && (
                    <button type="button" className="btn-danger btn-sm" onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}>
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {options.length < 6 && (
              <button type="button" className="btn-outline btn-sm" style={{ width: "fit-content", marginTop: 6 }} onClick={() => setOptions((prev) => [...prev, ""])}>
                <Plus size={14} /> Add option
              </button>
            )}
          </div>

          <button type="submit" className="btn-primary">Create Poll</button>
        </form>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete poll"
        message={`Delete "${deleteTarget?.question}" and all its votes?`}
        confirmLabel="Delete"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function AdminPollsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminPollsContent />
    </ProtectedRoute>
  );
}
