"use client";

import { Check, XCircle } from "lucide-react";

const LIFECYCLE = [
  { key: "Pending", label: "Reported" },
  { key: "Under Review", label: "Under Review" },
  { key: "Assigned", label: "Assigned" },
  { key: "In Progress", label: "In Progress" },
  { key: "Resolved", label: "Resolved" }
];

export default function LifecycleStepper({ status = "Pending", statusHistory = [] }) {
  const isRejected = status === "Rejected";
  const currentIdx = LIFECYCLE.findIndex((s) => s.key === status);

  const historyMap = new Map();
  (statusHistory || []).forEach((h) => {
    historyMap.set(h.status, h.changedAt);
  });

  return (
    <div className="stepper-wrap">
      {isRejected && (
        <div className="alert alert-error" style={{ marginBottom: 14 }}>
          <XCircle size={16} />
          <span>This complaint was marked as Rejected. Check the history below for details.</span>
        </div>
      )}

      <div className="stepper-grid" role="list" aria-label="Issue lifecycle progress">
        {LIFECYCLE.map((step, idx) => {
          const completed = !isRejected && (currentIdx > idx || status === "Resolved");
          const active = !isRejected && currentIdx === idx && status !== "Resolved";
          const reached = historyMap.get(step.key);
          return (
            <div
              key={step.key}
              role="listitem"
              className={`stepper-step ${completed ? "is-done" : ""} ${active ? "is-active" : ""}`}
            >
              <div className="stepper-node">
                {completed ? <Check size={14} strokeWidth={2.8} /> : <span>{idx + 1}</span>}
              </div>
              <div className="stepper-text">
                <strong>{step.label}</strong>
                {reached && (
                  <span>
                    {new Date(reached).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric"
                    })}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
