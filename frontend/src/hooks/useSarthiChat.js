"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const SESSION_KEY_STORAGE = "civic_pulse_sarthi_session";

function getOrCreateSessionKey() {
  if (typeof window === "undefined") return "";
  const existing = localStorage.getItem(SESSION_KEY_STORAGE);
  if (existing) return existing;
  const generated = `sarthi_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  localStorage.setItem(SESSION_KEY_STORAGE, generated);
  return generated;
}

export function useSarthiChat() {
  const { user, isAuthenticated } = useAuth();
  const [sessionKey, setSessionKey] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState(null);
  const [language, setLanguage] = useState("auto");
  const [suggestions, setSuggestions] = useState([]);
  const [sending, setSending] = useState(false);
  const [hydrating, setHydrating] = useState(false);
  const [error, setError] = useState("");
  const [lastRequest, setLastRequest] = useState(null);
  const prevUserIdRef = useRef(user?._id || null);

  const loadSession = useCallback(async (key) => {
    if (!key) return;
    setHydrating(true);
    try {
      const res = await api.get(`/ai/sessions/${key}`, { auth: true });
      const data = res?.data;
      if (data) {
        setMessages(
          (data.messages || []).map((m, idx) => ({
            id: `hist-${idx}-${m.createdAt || ""}`,
            role: m.role,
            text: m.text,
            language: m.language,
            intent: m.intent,
            trackingId: m.trackingId,
            imageUrl: m.imageUrl,
            createdAt: m.createdAt
          }))
        );
        setDraft(data.draft || null);
        if (data.languagePreference) setLanguage(data.languagePreference);
      }
    } catch {
      // Session belongs to another account or expired: issue a fresh session key
      const fresh = `sarthi_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(SESSION_KEY_STORAGE, fresh);
      setSessionKey(fresh);
      setMessages([]);
      setDraft(null);
    } finally {
      setHydrating(false);
    }
  }, []);

  useEffect(() => {
    const key = getOrCreateSessionKey();
    setSessionKey(key);
    loadSession(key);
  }, [loadSession]);

  // Reset private chat context if user signs out or switches account
  useEffect(() => {
    const currentId = user?._id || null;
    if (prevUserIdRef.current && prevUserIdRef.current !== currentId) {
      const fresh = `sarthi_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(SESSION_KEY_STORAGE, fresh);
      setSessionKey(fresh);
      setMessages([]);
      setDraft(null);
      setSuggestions([]);
      setError("");
    }
    prevUserIdRef.current = currentId;
  }, [user]);

  const sendMessage = useCallback(
    async ({
      text = "",
      file = null,
      confirmSubmit = false,
      cancelDraft = false,
      draftPatch = null
    } = {}) => {
      const trimmed = String(text || "").trim();
      if (!trimmed && !file && !confirmSubmit && !cancelDraft) return null;

      setError("");
      setSending(true);
      const activeKey = sessionKey || getOrCreateSessionKey();
      setLastRequest({ text: trimmed, file, confirmSubmit, cancelDraft, draftPatch });

      let previewObjectUrl = "";
      if (file) {
        previewObjectUrl = URL.createObjectURL(file);
      }

      const optimisticText =
        trimmed ||
        (file ? "Please analyze this photo" : confirmSubmit ? "Confirm and submit complaint" : "Cancel draft");

      const tempId = `local-${Date.now()}`;
      if (!cancelDraft) {
        setMessages((prev) => [
          ...prev,
          {
            id: tempId,
            role: "user",
            text: optimisticText,
            previewImage: previewObjectUrl,
            createdAt: new Date().toISOString()
          }
        ]);
      }

      try {
        let res;
        if (file) {
          const fd = new FormData();
          fd.append("sessionKey", activeKey);
          fd.append("language", language);
          if (trimmed) fd.append("message", trimmed);
          if (confirmSubmit) fd.append("confirmSubmit", "true");
          if (cancelDraft) fd.append("cancelDraft", "true");
          if (draftPatch) fd.append("draftPatch", JSON.stringify(draftPatch));
          fd.append("image", file);
          res = await api.post("/ai/chat", fd, { isFormData: true });
        } else {
          res = await api.post("/ai/chat", {
            sessionKey: activeKey,
            language,
            message: trimmed,
            confirmSubmit,
            cancelDraft,
            draftPatch
          });
        }

        const payload = res?.data;
        if (payload?.sessionKey && payload.sessionKey !== activeKey) {
          setSessionKey(payload.sessionKey);
          localStorage.setItem(SESSION_KEY_STORAGE, payload.sessionKey);
        }

        setDraft(payload?.draft || null);
        setSuggestions(payload?.suggestions || []);

        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: "assistant",
            text: payload?.reply || "",
            language: payload?.language || "en",
            intent: payload?.intent || "general",
            requiresAuth: Boolean(payload?.requiresAuth),
            trackedIssue: payload?.trackedIssue || null,
            myIssues: payload?.myIssues || null,
            imageAnalysis: payload?.imageAnalysis || null,
            issue: payload?.issue || null,
            createdAt: new Date().toISOString()
          }
        ]);

        return payload;
      } catch (err) {
        setError(err.message || "Unable to reach Sarthi right now. Please retry.");
        return null;
      } finally {
        setSending(false);
      }
    },
    [language, sessionKey]
  );

  const retryLast = useCallback(() => {
    if (!lastRequest || sending) return;
    return sendMessage(lastRequest);
  }, [lastRequest, sending, sendMessage]);

  const clearChat = useCallback(async () => {
    const key = sessionKey;
    setMessages([]);
    setDraft(null);
    setSuggestions([]);
    setError("");
    setLastRequest(null);
    if (key) {
      try {
        await api.delete(`/ai/sessions/${key}`);
      } catch {
        // Ignore cleanup failure
      }
    }
    const fresh = `sarthi_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(SESSION_KEY_STORAGE, fresh);
    setSessionKey(fresh);
  }, [sessionKey]);

  const updateDraftField = useCallback((field, value) => {
    setDraft((prev) => (prev ? { ...prev, [field]: value } : prev));
  }, []);

  return {
    isAuthenticated,
    user,
    messages,
    draft,
    language,
    setLanguage,
    suggestions,
    sending,
    hydrating,
    error,
    sendMessage,
    retryLast,
    clearChat,
    updateDraftField
  };
}
