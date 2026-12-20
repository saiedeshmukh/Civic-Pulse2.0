"use client";

import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, ExternalLink, MapPin, ShieldAlert, Sparkles } from "lucide-react";
import { PriorityBadge, StatusBadge } from "./StatusBadge";
import { resolveImageUrl } from "@/lib/constants";

export default function SarthiMessage({ msg, onNavigate }) {
  const isUser = msg.role === "user";

  return (
    <div className={`sarthi-msg-row ${isUser ? "is-user" : "is-assistant"}`}>
      {!isUser && (
        <span className="sarthi-msg-avatar" aria-hidden="true">
          <Sparkles size={13} />
        </span>
      )}

      <div className={`sarthi-bubble ${isUser ? "is-user" : "is-assistant"}`}>
        {(msg.previewImage || msg.imageUrl) && (
          <Image
            src={msg.previewImage || resolveImageUrl(msg.imageUrl)}
            alt="Attached civic issue"
            width={320}
            height={160}
            unoptimized
            className="sarthi-msg-img"
          />
        )}

        <p className="sarthi-msg-text">{msg.text}</p>

        {/* Image analysis summary card */}
        {msg.imageAnalysis && (
          <div className="sarthi-embed-card">
            <div className="sarthi-embed-head">
              <strong>{msg.imageAnalysis.issueType || "Photo Assessment"}</strong>
              <span className="badge badge-priority-low">
                {msg.imageAnalysis.confidence} confidence
              </span>
            </div>
            <div className="sarthi-embed-badges">
              <span className="badge badge-priority-low">{msg.imageAnalysis.category}</span>
              <PriorityBadge priority={msg.imageAnalysis.priority} />
              {msg.imageAnalysis.suggestedDepartment?.name && (
                <span className="badge badge-status-assigned">
                  {msg.imageAnalysis.suggestedDepartment.name}
                </span>
              )}
            </div>
            {Array.isArray(msg.imageAnalysis.visibleEvidence) &&
              msg.imageAnalysis.visibleEvidence.length > 0 && (
                <ul className="sarthi-evidence-list">
                  {msg.imageAnalysis.visibleEvidence.map((ev, i) => (
                    <li key={i}>{ev}</li>
                  ))}
                </ul>
              )}
          </div>
        )}

        {/* Single tracked issue card */}
        {msg.trackedIssue && (
          <div className="sarthi-embed-card">
            <div className="sarthi-embed-head">
              <span className="tracking-code">{msg.trackedIssue.trackingId}</span>
              <StatusBadge status={msg.trackedIssue.status} />
            </div>
            <strong className="sarthi-embed-title">{msg.trackedIssue.title}</strong>
            <div className="sarthi-embed-meta">
              <span>
                <MapPin size={12} /> {msg.trackedIssue.location}
              </span>
              {msg.trackedIssue.department?.name && (
                <span>{msg.trackedIssue.department.name}</span>
              )}
            </div>
            <Link
              href={`/issues/${msg.trackedIssue.trackingId}`}
              className="sarthi-embed-link"
              onClick={onNavigate}
            >
              View full timeline <ExternalLink size={12} />
            </Link>
          </div>
        )}

        {/* Citizen complaint history compact list */}
        {Array.isArray(msg.myIssues) && msg.myIssues.length > 0 && (
          <div className="sarthi-embed-list">
            {msg.myIssues.map((item) => (
              <Link
                key={item.trackingId}
                href={`/issues/${item.trackingId}`}
                className="sarthi-embed-row"
                onClick={onNavigate}
              >
                <div style={{ minWidth: 0 }}>
                  <span className="tracking-code">{item.trackingId}</span>
                  <p className="sarthi-embed-row-title">{item.title}</p>
                </div>
                <StatusBadge status={item.status} />
              </Link>
            ))}
          </div>
        )}

        {/* Registered complaint confirmation card */}
        {msg.issue && (
          <div className="sarthi-embed-card is-success">
            <div className="sarthi-embed-head">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--coral)", fontWeight: 700, fontSize: 12.5 }}>
                <CheckCircle2 size={14} /> Registered
              </span>
              <span className="tracking-code">{msg.issue.trackingId}</span>
            </div>
            <strong className="sarthi-embed-title">{msg.issue.title}</strong>
            <div className="sarthi-embed-badges">
              <span className="badge badge-priority-low">{msg.issue.category}</span>
              <PriorityBadge priority={msg.issue.priority} />
            </div>
            <Link
              href={`/issues/${msg.issue.trackingId}`}
              className="sarthi-embed-link"
              onClick={onNavigate}
            >
              Track complaint <ExternalLink size={12} />
            </Link>
          </div>
        )}

        {/* Auth required CTA */}
        {msg.requiresAuth && (
          <Link href="/login" className="btn-primary btn-sm" style={{ marginTop: 8, width: "fit-content" }} onClick={onNavigate}>
            <ShieldAlert size={13} /> Sign in to continue
          </Link>
        )}

        {/* Link for restored history tracking ID */}
        {!msg.trackedIssue && !msg.issue && msg.trackingId && (
          <Link
            href={`/issues/${msg.trackingId}`}
            className="sarthi-embed-link"
            style={{ marginTop: 6 }}
            onClick={onNavigate}
          >
            Open {msg.trackingId} <ExternalLink size={12} />
          </Link>
        )}
      </div>
    </div>
  );
}
