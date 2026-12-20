"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  X
} from "lucide-react";
import { useSarthiChat } from "@/hooks/useSarthiChat";
import { useToast } from "@/context/ToastContext";
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  resolveImageUrl
} from "@/lib/constants";
import SarthiMessage from "./SarthiMessage";
import OrbitalLogoLoader from "./OrbitalLogoLoader";

const LANGUAGE_OPTIONS = [
  { key: "auto", label: "Auto" },
  { key: "en", label: "EN" },
  { key: "hi", label: "हिं" },
  { key: "mr", label: "मरा" }
];

const STARTER_PROMPTS = [
  {
    label: "Report garbage issue",
    text: "My area has a major garbage problem"
  },
  {
    label: "Track complaint",
    text: "How can I track a complaint ID?"
  },
  {
    label: "My complaints",
    text: "Show my complaints"
  },
  {
    label: "मराठी मदत",
    text: "माझ्या भागात पाणी येत नाही, तक्रार नोंदवायची आहे"
  }
];

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);

export default function SarthiAssistant() {
  const toast = useToast();
  const {
    isAuthenticated,
    user,
    messages,
    draft,
    language,
    setLanguage,
    suggestions,
    sending,
    error,
    sendMessage,
    retryLast,
    clearChat,
    updateDraftField
  } = useSarthiChat();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [attachedFile, setAttachedFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");
  const fileInputRef = useRef(null);
  const listEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [open, messages.length, sending, draft?.awaitingConfirmation]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => textareaRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [open]);

  const clearAttachment = () => {
    if (filePreview) URL.revokeObjectURL(filePreview);
    setAttachedFile(null);
    setFilePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error("Please select a JPEG, PNG, WebP, or GIF image.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image exceeds the 5 MB size limit.");
      e.target.value = "";
      return;
    }
    if (filePreview) URL.revokeObjectURL(filePreview);
    setAttachedFile(file);
    setFilePreview(URL.createObjectURL(file));
  };

  const handleSend = async (overrideText = null) => {
    if (sending) return;
    const textToSend = overrideText !== null ? overrideText : input;
    const fileToSend = overrideText !== null ? null : attachedFile;

    if (!String(textToSend || "").trim() && !fileToSend) return;

    if (overrideText === null) {
      setInput("");
      clearAttachment();
    }

    await sendMessage({ text: textToSend, file: fileToSend });
  };

  const handleConfirmDraft = async () => {
    if (!draft || sending) return;
    const res = await sendMessage({
      confirmSubmit: true,
      draftPatch: {
        title: draft.title,
        category: draft.category,
        priority: draft.priority,
        location: draft.location,
        ward: draft.ward,
        description: draft.description
      }
    });
    if (res?.issue?.trackingId) {
      toast.success(`Submitted ${res.issue.trackingId}`);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const showDraftPreview = Boolean(draft?.active && draft?.awaitingConfirmation);
  const firstName = user?.name?.split(" ")[0];

  return (
    <>
      {/* Floating Sarthi Launcher */}
      {!open && (
        <button
          type="button"
          className="sarthi-launcher"
          onClick={() => setOpen(true)}
          aria-label="Open Sarthi Civic Assistant"
        >
          <span className="sarthi-launcher-orb" aria-hidden="true">
            <OrbitalLogoLoader size="xs" speed={2.2} active />
          </span>
          <span className="sarthi-launcher-copy">
            <strong>Ask Sarthi</strong>
            <span>Civic Guide · EN / हिं / मरा</span>
          </span>
          <MessageSquareText size={16} className="sarthi-launcher-icon" />
        </button>
      )}

      {/* Sarthi Chat Drawer / Sheet */}
      {open && (
        <section
          className="sarthi-drawer"
          role="dialog"
          aria-modal="false"
          aria-label="Sarthi Civic Assistant"
        >
          <header className="sarthi-header">
            <div className="sarthi-header-top">
              <div className="sarthi-header-id">
                <div className="sarthi-avatar">
                  <OrbitalLogoLoader size="sm" speed={1.8} active={sending} />
                </div>
                <div className="sarthi-header-copy">
                  <div className="sarthi-title-row">
                    <h2 className="sarthi-title">Sarthi</h2>
                    <span className="sarthi-online-pill">AI Guide</span>
                  </div>
                  <p className="sarthi-subtitle">
                    Report issues, track IDs & civic help
                  </p>
                </div>
              </div>

              <div className="sarthi-header-buttons">
                {messages.length > 0 && (
                  <button
                    type="button"
                    className="icon-btn-sm"
                    onClick={clearChat}
                    title="New conversation"
                    aria-label="Start new conversation"
                  >
                    <RotateCcw size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn-sm"
                  onClick={() => setOpen(false)}
                  title="Close Sarthi"
                  aria-label="Close Sarthi"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="sarthi-header-actions">
              <div className="sarthi-lang-group" role="group" aria-label="Language preference">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`sarthi-lang-btn ${language === opt.key ? "active" : ""}`}
                    onClick={() => setLanguage(opt.key)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </header>

          <div className="sarthi-messages">
            {/* Welcome Card */}
            <div className="sarthi-welcome">
              <div className="sarthi-welcome-head">
                <Sparkles size={15} />
                <strong>
                  {firstName ? `Namaste ${firstName}, I'm Sarthi` : "Namaste, I'm Sarthi"}
                </strong>
              </div>
              <p>
                Ask in <strong>English</strong>, <strong>हिंदी</strong>, or{" "}
                <strong>मराठी</strong> — I can help register complaints from text
                or photos, track <code>CP-YYYY-XXXX</code> IDs, and explain civic rules.
              </p>

              {messages.length === 0 && (
                <div className="sarthi-starter-grid">
                  {STARTER_PROMPTS.map((sp) => (
                    <button
                      key={sp.label}
                      type="button"
                      className="sarthi-starter-chip"
                      onClick={() => handleSend(sp.text)}
                      disabled={sending}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {messages.map((msg) => (
              <SarthiMessage
                key={msg.id}
                msg={msg}
                onNavigate={() => {
                  if (typeof window !== "undefined" && window.innerWidth <= 640) {
                    setOpen(false);
                  }
                }}
              />
            ))}

            {sending && (
              <div className="sarthi-msg-row is-assistant">
                <span className="sarthi-msg-avatar" aria-hidden="true">
                  <Sparkles size={13} />
                </span>
                <div className="sarthi-bubble is-assistant sarthi-typing">
                  <OrbitalLogoLoader size="xs" speed={1.2} active />
                  <span>Sarthi is thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="alert alert-error sarthi-error-bar" role="alert">
                <span>{error}</span>
                <button
                  type="button"
                  className="alert-action"
                  onClick={retryLast}
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <RefreshCw size={12} /> Retry
                </button>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Interactive Editable Complaint Confirmation Preview */}
          {showDraftPreview && (
            <div className="sarthi-draft-card">
              <div className="sarthi-draft-head">
                <strong>Complaint preview — review & confirm</strong>
                {draft.departmentName && (
                  <span className="badge badge-status-assigned">{draft.departmentName}</span>
                )}
              </div>

              {draft.imageUrl && (
                <img
                  src={resolveImageUrl(draft.imageUrl)}
                  alt="Complaint evidence"
                  className="sarthi-draft-img"
                />
              )}

              <div className="sarthi-draft-fields">
                <input
                  type="text"
                  aria-label="Complaint title"
                  value={draft.title || ""}
                  onChange={(e) => updateDraftField("title", e.target.value)}
                  placeholder="Issue title"
                />
                <div className="sarthi-draft-row">
                  <select
                    aria-label="Complaint category"
                    value={draft.category || "Other"}
                    onChange={(e) => updateDraftField("category", e.target.value)}
                  >
                    {ISSUE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Complaint priority"
                    value={draft.priority || "Medium"}
                    onChange={(e) => updateDraftField("priority", e.target.value)}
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
                  onChange={(e) => updateDraftField("location", e.target.value)}
                  placeholder="Location / landmark"
                />
                <textarea
                  rows={2}
                  aria-label="Complaint description"
                  value={draft.description || ""}
                  onChange={(e) => updateDraftField("description", e.target.value)}
                  placeholder="Description"
                />
              </div>

              <div className="sarthi-draft-actions">
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  onClick={() => sendMessage({ cancelDraft: true })}
                  disabled={sending}
                >
                  Cancel
                </button>
                {isAuthenticated ? (
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={handleConfirmDraft}
                    disabled={sending}
                  >
                    <Check size={14} /> Confirm & Submit
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="btn-primary btn-sm"
                    onClick={() => setOpen(false)}
                  >
                    Sign in to Submit
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Contextual Suggestions */}
          {suggestions.length > 0 && !sending && !showDraftPreview && (
            <div className="sarthi-suggestions">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="sarthi-suggestion-pill"
                  onClick={() => handleSend(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Composer */}
          <form
            className="sarthi-composer"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            {filePreview && (
              <div className="sarthi-attach-preview">
                <img src={filePreview} alt="Selected upload" />
                <span>{attachedFile?.name}</span>
                <button
                  type="button"
                  className="icon-btn-sm"
                  onClick={clearAttachment}
                  aria-label="Remove attached image"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            <div className="sarthi-composer-row">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sarthi-file-hidden"
                onChange={handleFileChange}
                aria-label="Upload civic issue photo"
              />
              <button
                type="button"
                className="icon-btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={sending}
                title="Attach civic issue photo"
                aria-label="Attach civic issue photo"
              >
                <Camera size={16} />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  language === "mr"
                    ? "तुमची तक्रार किंवा प्रश्न लिहा..."
                    : language === "hi"
                    ? "अपनी शिकायत या सवाल लिखें..."
                    : "Ask Sarthi or describe a civic issue..."
                }
                maxLength={1500}
                disabled={sending}
              />

              <button
                type="submit"
                className="sarthi-send-btn"
                disabled={sending || (!input.trim() && !attachedFile)}
                aria-label="Send message to Sarthi"
              >
                <Send size={15} />
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
