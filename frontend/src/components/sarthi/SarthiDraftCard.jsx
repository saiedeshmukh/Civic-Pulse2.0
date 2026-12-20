"use client";

import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  resolveImageUrl
} from "@/lib/constants";

export default function SarthiDraftCard({
  draft,
  sending,
  isAuthenticated,
  onUpdateField,
  onCancel,
  onConfirm,
  onCloseDrawer
}) {
  return (
    <div className="sarthi-draft-card">
      <div className="sarthi-draft-head">
        <strong>Complaint preview — review & confirm</strong>
        {draft.departmentName && (
          <span className="badge badge-status-assigned">{draft.departmentName}</span>
        )}
      </div>

      {draft.imageUrl && (
        <Image
          src={resolveImageUrl(draft.imageUrl)}
          alt="Complaint evidence"
          width={320}
          height={88}
          unoptimized
          className="sarthi-draft-img"
        />
      )}

      <div className="sarthi-draft-fields">
        <input
          type="text"
          aria-label="Complaint title"
          value={draft.title || ""}
          onChange={(e) => onUpdateField("title", e.target.value)}
          placeholder="Issue title"
        />
        <div className="sarthi-draft-row">
          <select
            aria-label="Complaint category"
            value={draft.category || "Other"}
            onChange={(e) => onUpdateField("category", e.target.value)}
          >
            {ISSUE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Complaint priority"
            value={draft.priority || "Medium"}
            onChange={(e) => onUpdateField("priority", e.target.value)}
          >
            {ISSUE_PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <input
          type="text"
          aria-label="Complaint location"
          value={draft.location || ""}
          onChange={(e) => onUpdateField("location", e.target.value)}
          placeholder="Location / landmark"
        />
        <textarea
          rows={2}
          aria-label="Complaint description"
          value={draft.description || ""}
          onChange={(e) => onUpdateField("description", e.target.value)}
          placeholder="Description"
        />
      </div>

      <div className="sarthi-draft-actions">
        <button
          type="button"
          className="btn-outline btn-sm"
          onClick={onCancel}
          disabled={sending}
        >
          Cancel
        </button>
        {isAuthenticated ? (
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={onConfirm}
            disabled={sending}
          >
            <Check size={14} /> Confirm & Submit
          </button>
        ) : (
          <Link
            href="/login"
            className="btn-primary btn-sm"
            onClick={onCloseDrawer}
          >
            Sign in to Submit
          </Link>
        )}
      </div>
    </div>
  );
}
