const crypto = require("crypto");
const env = require("../config/env");
const AiConversation = require("../models/AiConversation");
const {
  handleSarthiChat,
  analyzeComplaintImage
} = require("../services/ai/aiOrchestrator");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

function parseDraftPatch(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

function sanitizeSessionKey(raw) {
  if (!raw || typeof raw !== "string") return "";
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
}

async function resolveConversation(sessionKey, user) {
  if (!sessionKey) {
    return new AiConversation({
      sessionKey: `sarthi_${crypto.randomUUID()}`,
      user: user?._id || null
    });
  }

  const existing = await AiConversation.findOne({ sessionKey });
  if (!existing) {
    return new AiConversation({
      sessionKey,
      user: user?._id || null
    });
  }

  if (existing.user && (!user?._id || String(existing.user) !== String(user._id))) {
    throw new AppError("You do not have access to this conversation session.", 403);
  }

  if (!existing.user && user?._id) {
    existing.user = user._id;
  }

  return existing;
}

// POST /api/ai/chat (Public/Auth via optionalProtect)
const chatWithSarthi = asyncHandler(async (req, res) => {
  const startedAt = Date.now();
  const rawMessage = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  const confirmSubmit =
    req.body?.confirmSubmit === true || req.body?.confirmSubmit === "true";
  const cancelDraft =
    req.body?.cancelDraft === true || req.body?.cancelDraft === "true";
  const languagePreference = ["auto", "en", "hi", "mr"].includes(req.body?.language)
    ? req.body.language
    : "auto";
  const draftPatch = parseDraftPatch(req.body?.draftPatch);
  const sessionKey = sanitizeSessionKey(req.body?.sessionKey);

  if (rawMessage.length > 1500) {
    throw new AppError("Message cannot exceed 1500 characters.", 400);
  }
  if (!rawMessage && !req.file && !confirmSubmit && !cancelDraft) {
    throw new AppError("Please enter a message or attach a photo for Sarthi.", 400);
  }

  const conversation = await resolveConversation(sessionKey, req.user);
  conversation.languagePreference = languagePreference;

  const result = await handleSarthiChat({
    conversation,
    user: req.user || null,
    message: rawMessage,
    languagePreference,
    confirmSubmit,
    cancelDraft,
    draftPatch,
    file: req.file || null
  });

  const userLogText =
    rawMessage ||
    (req.file ? "[Attached civic photo]" : confirmSubmit ? "Confirm & submit" : "Cancel draft");

  conversation.messages.push({
    role: "user",
    text: userLogText.slice(0, 1500),
    language: result.language,
    intent: result.intent,
    imageUrl: req.file?.filename ? `/uploads/${req.file.filename}` : ""
  });

  conversation.messages.push({
    role: "assistant",
    text: result.reply,
    language: result.language,
    intent: result.intent,
    provider: result.meta?.provider || "",
    trackingId: result.issue?.trackingId || result.trackedIssue?.trackingId || ""
  });

  conversation.lastDetectedLanguage = result.language;
  conversation.complaintDraft = result.draft || { active: false };
  await conversation.save();

  const durationMs = Date.now() - startedAt;
  console.info(
    `[SARTHI] intent=${result.intent} lang=${result.language} fallback=${Boolean(
      result.meta?.fallbackUsed
    )} durationMs=${durationMs}`
  );

  res.status(200).json({
    success: true,
    data: {
      sessionKey: conversation.sessionKey,
      reply: result.reply,
      language: result.language,
      intent: result.intent,
      sentiment: result.sentiment || null,
      urgency: result.urgency || null,
      requiresAuth: Boolean(result.requiresAuth),
      serviceUnavailable: Boolean(result.serviceUnavailable),
      trackedIssue: result.trackedIssue || null,
      myIssues: result.myIssues || null,
      imageAnalysis: result.imageAnalysis
        ? {
            isCivicIssue: result.imageAnalysis.isCivicIssue,
            issueType: result.imageAnalysis.issueType,
            title: result.imageAnalysis.title,
            category: result.imageAnalysis.category,
            priority: result.imageAnalysis.priority,
            description: result.imageAnalysis.description,
            confidence: result.imageAnalysis.confidence,
            visibleEvidence: result.imageAnalysis.visibleEvidence,
            imageUrl: result.imageAnalysis.imageUrl,
            suggestedDepartment: result.imageAnalysis.suggestedDepartment
          }
        : null,
      draft: result.draft?.active ? result.draft : null,
      issue: result.issue || null,
      suggestions: result.suggestions || []
    }
  });
});

// POST /api/ai/analyze-image (Authenticated — for /report form & Sarthi upload)
const analyzeIssueImage = asyncHandler(async (req, res) => {
  const language = ["auto", "en", "hi", "mr"].includes(req.body?.language)
    ? req.body.language
    : "auto";
  const hint = typeof req.body?.hint === "string" ? req.body.hint.trim().slice(0, 300) : "";

  const analysis = await analyzeComplaintImage({
    file: req.file || null,
    language,
    hint
  });

  res.status(200).json({
    success: true,
    data: {
      isCivicIssue: analysis.isCivicIssue,
      issueType: analysis.issueType,
      title: analysis.title,
      category: analysis.category,
      priority: analysis.priority,
      description: analysis.description,
      confidence: analysis.confidence,
      visibleEvidence: analysis.visibleEvidence,
      imageUrl: analysis.imageUrl,
      suggestedDepartment: analysis.suggestedDepartment
    }
  });
});

// GET /api/ai/sessions/:sessionKey
const getSessionHistory = asyncHandler(async (req, res) => {
  const sessionKey = sanitizeSessionKey(req.params.sessionKey);
  if (!sessionKey) {
    throw new AppError("Invalid session key.", 400);
  }

  const conversation = await AiConversation.findOne({ sessionKey }).lean();
  if (!conversation) {
    return res.status(200).json({
      success: true,
      data: {
        sessionKey,
        languagePreference: "auto",
        draft: null,
        messages: []
      }
    });
  }

  if (
    conversation.user &&
    (!req.user?._id || String(conversation.user) !== String(req.user._id))
  ) {
    throw new AppError("You do not have access to this conversation session.", 403);
  }

  res.status(200).json({
    success: true,
    data: {
      sessionKey: conversation.sessionKey,
      languagePreference: conversation.languagePreference,
      draft: conversation.complaintDraft?.active ? conversation.complaintDraft : null,
      messages: (conversation.messages || []).map((m) => ({
        role: m.role,
        text: m.text,
        language: m.language,
        intent: m.intent,
        trackingId: m.trackingId || "",
        imageUrl: m.imageUrl || "",
        createdAt: m.createdAt
      }))
    }
  });
});

// DELETE /api/ai/sessions/:sessionKey
const clearSessionHistory = asyncHandler(async (req, res) => {
  const sessionKey = sanitizeSessionKey(req.params.sessionKey);
  if (!sessionKey) {
    throw new AppError("Invalid session key.", 400);
  }

  const conversation = await AiConversation.findOne({ sessionKey });
  if (conversation) {
    if (
      conversation.user &&
      (!req.user?._id || String(conversation.user) !== String(req.user._id))
    ) {
      throw new AppError("You do not have access to this conversation session.", 403);
    }
    await AiConversation.deleteOne({ _id: conversation._id });
  }

  res.status(200).json({
    success: true,
    message: "Conversation cleared."
  });
});

// GET /api/ai/health
const getAiHealth = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "ready",
      capabilities: {
        chat: Boolean(env.NVIDIA_API_KEY || env.GEMINI_API_KEY),
        vision: Boolean(env.GEMINI_API_KEY),
        research: Boolean(env.TAVILY_API_KEY && (env.GEMINI_API_KEY || env.NVIDIA_API_KEY)),
        tracking: true
      }
    }
  });
});

module.exports = {
  chatWithSarthi,
  analyzeIssueImage,
  getSessionHistory,
  clearSessionHistory,
  getAiHealth
};
