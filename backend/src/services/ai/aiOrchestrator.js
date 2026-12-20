const crypto = require("crypto");
const { callNvidiaChat, parseJsonObject } = require("./providers/nvidiaProvider");
const { callGemini } = require("./providers/geminiProvider");
const { searchTavily } = require("./providers/tavilyProvider");
const { buildSarthiChatSystemPrompt } = require("./prompts");
const civicTools = require("./civicTools");
const {
  detectLanguage,
  isComplexComplaint,
  classifyIntent,
  selectRoutePlan
} = require("./intentLanguage");
const {
  sanitizeCategory,
  sanitizePriority,
  mergeDraft,
  isDraftReady,
  localizedStrings,
  buildDeterministicTrackingReply,
  buildDeterministicMyIssuesReply,
  sanitizePublicReply
} = require("./draftWorkflow");
const { analyzeComplaintImage } = require("./imageAnalysisService");

async function invokeWithFallback({ routePlan, systemPrompt, messages, jsonMode = true }, deps = {}) {
  const nvidiaFn = deps.callNvidiaChat || callNvidiaChat;
  const geminiFn = deps.callGemini || callGemini;

  const invokeSingle = async (providerName) => {
    if (providerName === "nvidia") {
      return nvidiaFn(
        {
          messages: [{ role: "system", content: systemPrompt }, ...messages],
          jsonMode
        },
        deps.nvidiaDeps
      );
    }
    return geminiFn(
      {
        systemPrompt,
        messages,
        jsonMode
      },
      deps.geminiDeps
    );
  };

  try {
    const res = await invokeSingle(routePlan.primary);
    return { ...res, fallbackUsed: false };
  } catch (primaryErr) {
    if (!routePlan.fallback) {
      throw primaryErr;
    }
    const res = await invokeSingle(routePlan.fallback);
    return { ...res, fallbackUsed: true, primaryErrorCode: primaryErr.code || "ERROR" };
  }
}

/**
 * Central conversational orchestrator for Sarthi AI.
 */
async function handleSarthiChat(
  {
    conversation,
    user = null,
    message = "",
    languagePreference = "auto",
    confirmSubmit = false,
    cancelDraft = false,
    draftPatch = null,
    file = null
  },
  deps = {}
) {
  const tools = deps.civicTools || civicTools;
  const tavilyFn = deps.searchTavily || searchTavily;

  const trimmedMessage = String(message || "").trim();
  const language = detectLanguage(trimmedMessage, languagePreference);
  const strings = localizedStrings(language);
  const trackingId = tools.extractTrackingId(trimmedMessage);
  let activeDraft = conversation?.complaintDraft
    ? { ...(conversation.complaintDraft.toObject?.() || conversation.complaintDraft) }
    : {};

  if (draftPatch && typeof draftPatch === "object") {
    const prevCategory = activeDraft.category;
    activeDraft = mergeDraft(activeDraft, { ...draftPatch, isComplaint: true }, "", user);
    if (draftPatch.category && draftPatch.category !== prevCategory) {
      const updatedDept = await tools.resolveSuggestedDepartment(activeDraft.category);
      activeDraft.departmentId = updatedDept ? updatedDept.id : null;
      activeDraft.departmentName = updatedDept ? updatedDept.name : "";
    }
  }

  // 1. Handle explicit draft cancellation
  if (cancelDraft) {
    return {
      reply: strings.draftCancelled,
      language,
      intent: "cancel_complaint",
      draft: { active: false },
      suggestions:
        language === "mr"
          ? ["नवीन तक्रार नोंदवा", "तक्रार ट्रॅक करा"]
          : language === "hi"
          ? ["नई शिकायत दर्ज करें", "शिकायत ट्रैक करें"]
          : ["Report an issue", "Track a complaint"],
      meta: { provider: "deterministic", fallbackUsed: false }
    };
  }

  // 2. Handle explicit complaint submission confirmation
  if (confirmSubmit) {
    if (!user?._id) {
      return {
        reply: strings.signInToSubmit,
        language,
        intent: "auth_required",
        requiresAuth: true,
        draft: activeDraft,
        meta: { provider: "deterministic", fallbackUsed: false }
      };
    }

    if (!activeDraft.submissionKey) {
      activeDraft.submissionKey = `sarthi-${user._id}-${crypto.randomUUID()}`;
    }

    const createdIssue = await tools.submitConfirmedComplaint({
      user,
      draft: activeDraft
    });

    return {
      reply: strings.submittedSuccess(createdIssue),
      language,
      intent: "complaint_submitted",
      issue: createdIssue,
      draft: { active: false },
      suggestions:
        language === "mr"
          ? [`${createdIssue.trackingId} स्थिती पहा`, "माझ्या तक्रारी पहा"]
          : language === "hi"
          ? [`${createdIssue.trackingId} की स्थिति देखें`, "मेरी शिकायतें देखें"]
          : [`Track ${createdIssue.trackingId}`, "View my complaints"],
      meta: { provider: "deterministic", fallbackUsed: false }
    };
  }

  // 3. Handle attached photo inside chat via Gemini Vision
  let imageAnalysis = null;
  if (file) {
    try {
      imageAnalysis = await analyzeComplaintImage(
        { file, language, hint: trimmedMessage },
        deps
      );
      activeDraft = mergeDraft(
        activeDraft,
        {
          isComplaint: imageAnalysis.isCivicIssue,
          title: imageAnalysis.title,
          category: imageAnalysis.category,
          priority: imageAnalysis.priority,
          description: imageAnalysis.description
        },
        trimmedMessage,
        user
      );
      if (imageAnalysis.imageUrl) {
        activeDraft.imageUrl = imageAnalysis.imageUrl;
      }
      if (imageAnalysis.suggestedDepartment) {
        activeDraft.departmentId = imageAnalysis.suggestedDepartment.id;
        activeDraft.departmentName = imageAnalysis.suggestedDepartment.name;
      }
    } catch {
      // Allow chat flow to continue cleanly if vision fails, while attaching uploaded image path
      if (file.filename) {
        activeDraft.imageUrl = `/uploads/${file.filename}`;
        activeDraft.active = true;
      }
    }
  }

  const intent = classifyIntent({
    message: trimmedMessage,
    hasImage: Boolean(file && !trimmedMessage),
    trackingId,
    activeDraft
  });

  if (intent === "cancel_complaint") {
    return {
      reply: strings.draftCancelled,
      language,
      intent: "cancel_complaint",
      draft: { active: false },
      meta: { provider: "deterministic", fallbackUsed: false }
    };
  }

  if (intent === "confirm_complaint") {
    return handleSarthiChat(
      {
        conversation,
        user,
        message: trimmedMessage,
        languagePreference: language,
        confirmSubmit: true,
        draftPatch
      },
      deps
    );
  }

  // 4. Grounded DB & Tavily context gathering before LLM call
  const civicContext = {};
  let trackedIssue = null;
  let myIssuesSummary = null;

  if (trackingId) {
    trackedIssue = await tools.lookupIssueByTrackingId(trackingId);
    if (!trackedIssue) {
      return {
        reply: strings.notFoundTracking(trackingId),
        language,
        intent: "track_issue",
        draft: activeDraft,
        meta: { provider: "deterministic", fallbackUsed: false }
      };
    }
    civicContext.trackedIssue = trackedIssue;
  }

  if (intent === "my_issues") {
    if (!user?._id) {
      return {
        reply: strings.signInForHistory,
        language,
        intent: "auth_required",
        requiresAuth: true,
        draft: activeDraft,
        meta: { provider: "deterministic", fallbackUsed: false }
      };
    }
    myIssuesSummary = await tools.getCitizenIssuesSummary(user, 5);
    if (!myIssuesSummary || myIssuesSummary.total === 0) {
      return {
        reply: strings.noComplaints,
        language,
        intent: "my_issues",
        draft: activeDraft,
        meta: { provider: "deterministic", fallbackUsed: false }
      };
    }
    civicContext.myIssues = myIssuesSummary;
  }

  if (intent === "report_issue" || intent === "general" || imageAnalysis) {
    civicContext.departments = await tools.getDepartmentsSummary();
  }

  const complex = isComplexComplaint(trimmedMessage, activeDraft);
  const routePlan = selectRoutePlan({ intent, language, complex });

  if (routePlan.useTavily && trimmedMessage) {
    try {
      const tavilyData = await tavilyFn(
        { query: `${trimmedMessage} India civic municipal rules schemes` },
        deps.tavilyDeps
      );
      if (tavilyData?.results?.length) {
        civicContext.webResearch = tavilyData.results;
      }
    } catch {
      // Proceed gracefully without web research if Tavily is unavailable or unconfigured
    }
  }

  if (imageAnalysis) {
    civicContext.imageAnalysis = imageAnalysis;
  }

  // 5. Build bounded history (last 10 messages) & call Orchestrator LLM with fallback
  const history = Array.isArray(conversation?.messages)
    ? conversation.messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.text
      }))
    : [];

  const userTurnText =
    trimmedMessage || (imageAnalysis ? `Uploaded photo: ${imageAnalysis.issueType}` : "");
  const systemPrompt = buildSarthiChatSystemPrompt({
    language,
    isAuthenticated: Boolean(user?._id),
    userContext: user ? { ward: user.ward, location: user.location } : null,
    civicContext,
    activeDraft
  });

  try {
    const llmRes = await invokeWithFallback(
      {
        routePlan,
        systemPrompt,
        messages: [...history, { role: "user", content: userTurnText }],
        jsonMode: true
      },
      deps
    );

    const parsed = llmRes.json || parseJsonObject(llmRes.text);
    const rawReply = parsed?.reply || llmRes.text;
    const reply = sanitizePublicReply(rawReply);

    if (parsed?.draftUpdate?.isComplaint || activeDraft.active || imageAnalysis) {
      activeDraft = mergeDraft(
        activeDraft,
        parsed?.draftUpdate || {},
        trimmedMessage,
        user
      );
      if (activeDraft.category && !activeDraft.departmentId) {
        const dept = await tools.resolveSuggestedDepartment(activeDraft.category);
        if (dept) {
          activeDraft.departmentId = dept.id;
          activeDraft.departmentName = dept.name;
        }
      }
      activeDraft.awaitingConfirmation = isDraftReady(activeDraft);
      if (activeDraft.awaitingConfirmation && !activeDraft.submissionKey) {
        activeDraft.submissionKey = `sarthi-${user?._id || "guest"}-${crypto.randomUUID()}`;
      }
    }

    const suggestions = Array.isArray(parsed?.suggestions)
      ? parsed.suggestions.slice(0, 3).map((s) => String(s).slice(0, 60))
      : [];

    return {
      reply: reply || strings.aiUnavailable,
      language,
      intent: parsed?.intent || intent,
      sentiment: parsed?.sentiment || "concerned",
      urgency: sanitizePriority(parsed?.urgency, activeDraft.priority || "Medium"),
      trackedIssue,
      myIssues: myIssuesSummary?.items || null,
      imageAnalysis,
      draft: activeDraft,
      suggestions,
      meta: {
        provider: llmRes.provider,
        fallbackUsed: llmRes.fallbackUsed,
        routeReason: routePlan.reason
      }
    };
  } catch {
    // Graceful degradation: never break deterministic tracking/my-issues/image-assist if cloud LLM fails
    if (trackedIssue) {
      return {
        reply: buildDeterministicTrackingReply(trackedIssue, language),
        language,
        intent: "track_issue",
        trackedIssue,
        draft: activeDraft,
        meta: { provider: "deterministic_fallback", fallbackUsed: true }
      };
    }
    if (myIssuesSummary) {
      return {
        reply: buildDeterministicMyIssuesReply(myIssuesSummary, language),
        language,
        intent: "my_issues",
        myIssues: myIssuesSummary.items,
        draft: activeDraft,
        meta: { provider: "deterministic_fallback", fallbackUsed: true }
      };
    }

    return {
      reply: strings.aiUnavailable,
      language,
      intent,
      imageAnalysis,
      draft: activeDraft,
      serviceUnavailable: true,
      meta: { provider: "unavailable", fallbackUsed: true }
    };
  }
}

module.exports = {
  detectLanguage,
  isComplexComplaint,
  classifyIntent,
  selectRoutePlan,
  sanitizeCategory,
  sanitizePriority,
  handleSarthiChat,
  analyzeComplaintImage
};
