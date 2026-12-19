"use client";

import { useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";

export default function ConfirmModal({
  open,
  title = "Confirm action",
  message = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  busy = false,
  onConfirm,
  onCancel
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onCancel?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => !busy && onCancel?.()}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-row">
            {danger && (
              <span className="modal-icon-danger">
                <AlertTriangle size={18} />
              </span>
            )}
            <h3 id="confirm-modal-title">{title}</h3>
          </div>
          <button
            type="button"
            className="icon-btn-sm"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <p className="modal-body-text">{message}</p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-outline"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? "btn-danger-solid" : "btn-primary"}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
