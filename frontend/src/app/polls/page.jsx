"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { formatDate } from "@/lib/constants";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";

export default function PollsPage() {
  const toast = useToast();
  const { isAuthenticated } = useAuth();
  const [polls, setPolls] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [votingId, setVotingId] = useState(null);

  const loadPolls = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/polls", {
        params: { status: filter }
      });
      setPolls(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadPolls();
  }, [loadPolls]);

  const handleVote = async (pollId, optionIndex) => {
    if (!isAuthenticated) {
      toast.error("Please sign in to cast your vote.");
      return;
    }
    setVotingId(pollId);
    try {
      const res = await api.post(`/polls/${pollId}/vote`, { optionIndex });
      setPolls((prev) => prev.map((p) => (p._id === pollId ? res.data : p)));
      toast.success("Your vote has been recorded.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setVotingId(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Community polls</h1>
          <p className="page-subtitle">
            Participate in neighborhood proposals. One verified vote per resident per poll.
          </p>
        </div>

        <div className="chip-list">
          {["All", "active", "closed"].map((s) => (
            <button
              key={s}
              type="button"
              className={`chip ${filter === s ? "active" : ""}`}
              onClick={() => setFilter(s)}
            >
              {s === "All" ? "All polls" : s === "active" ? "Active" : "Closed"}
            </button>
          ))}
        </div>
      </div>

      {!isAuthenticated && (
        <div className="alert alert-success">
          <span>
            Want to vote?{" "}
            <Link href="/login" className="link-accent" style={{ textDecoration: "underline" }}>
              Sign in
            </Link>{" "}
            to cast your vote on active polls.
          </span>
        </div>
      )}

      <ErrorBanner message={error} onRetry={loadPolls} />

      {loading ? (
        <div className="card"><SkeletonList rows={3} /></div>
      ) : polls.length === 0 ? (
        <EmptyState
          title="No polls available"
          message="Check back soon for new municipal surveys and proposals."
        />
      ) : (
        <div className="grid-2">
          {polls.map((poll) => (
            <div key={poll._id} className="card form-stack">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span className="badge badge-priority-low">{poll.category}</span>
                <span className={`badge ${poll.status === "active" ? "badge-status-resolved" : "badge-status-pending"}`}>
                  {poll.status === "active" ? "Active" : "Closed"}
                </span>
              </div>

              <div>
                <h2 className="card-title">{poll.question}</h2>
                {poll.description && (
                  <p style={{ fontSize: 13.5, color: "var(--ivory-muted)", marginTop: 6 }}>
                    {poll.description}
                  </p>
                )}
              </div>

              <div className="form-stack" style={{ gap: 10 }}>
                {poll.options.map((opt, idx) => {
                  const selected = poll.userVotedOptionIndex === idx;
                  const disabled =
                    poll.status !== "active" ||
                    poll.hasVoted ||
                    votingId === poll._id;
                  return (
                    <button
                      key={opt._id || idx}
                      type="button"
                      className={`poll-option ${selected ? "selected" : ""}`}
                      disabled={disabled}
                      onClick={() => handleVote(poll._id, idx)}
                    >
                      <div
                        className="poll-option-fill"
                        style={{ width: `${opt.percentage}%` }}
                      />
                      <span style={{ minWidth: 0, overflowWrap: "break-word" }}>
                        {opt.text}
                        {selected ? " (Your vote)" : ""}
                      </span>
                      <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--ivory-soft)", whiteSpace: "nowrap", flexShrink: 0 }}>
                        {opt.voteCount} ({opt.percentage}%)
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--ivory-muted)", borderTop: "1px solid var(--border)", paddingTop: 12 }}>
                <span>{poll.totalVotes} total votes</span>
                <span>Created {formatDate(poll.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
