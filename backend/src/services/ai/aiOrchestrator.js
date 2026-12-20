const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES
} = require("../../constants/issueWorkflow");
const { callNvidiaChat, parseJsonObject } = require("./providers/nvidiaProvider");
const { callGemini } = require("./providers/geminiProvider");
const { searchTavily } = require("./providers/tavilyProvider");
const {
  buildSarthiChatSystemPrompt,
  buildImageAnalysisPrompt
} = require("./prompts");
const civicTools = require("./civicTools");
const { AppError } = require("../../middleware/errorHandler");

const MARATHI_WORDS = [
  "मराठी", "तक्रार", "रस्ता", "पाणी", "वीज", "दिवा", "नाही", "आहे", "आहेत",
  "माझी", "माझ्या", "माझा", "आमच्या", "तुम्ही", "करता", "करा", "कुठे", "कसे",
  "प्रभाग", "झाले", "भागात", "takrar", "rasta", "kachra", "pani", "ahe", "nahi",
  "majhi", "majhya", "marathi", "krupaya"
];

const HINDI_WORDS = [
  "शिकायत", "सड़क", "पानी", "बिजली", "मेरी", "मेरा", "मेरे", "हमारे", "है", "हैं",
  "नहीं", "करें", "कहाँ", "कैसे", "क्षेत्र", "मोहल्ला", "वार्ड", "समस्या",
  "shikayat", "sadak", "paani", "bijli", "meri", "mera", "kya", "kaise",
  "hai", "nahi", "karna", "mohalla", "mein"
];

const RESEARCH_KEYWORDS = [
  "scheme", "yojana", "rule", "rules", "policy", "policies", "guideline", "law",
  "government", "municipal", "helpline", "budget", "smart city", "swachh", "pmay",
  "योजना", "नियम", "सरकार", "नीति", "धोरण", "शासन", "कायदा"
];

const MY_ISSUES_KEYWORDS = [
  "my complaint", "my complaints", "my issue", "my issues", "my report", "my reports",
  "status of my", "मेरी शिकायत", "माझ्या तक्रारी", "meri shikayat", "majhya takrari"
];

const COMPLAINT_KEYWORDS = [
  "pothole", "garbage", "trash", "waste", "streetlight", "light", "water", "leak",
  "drain", "drainage", "sewage", "flood", "park", "safety", "broken", "overflow",
  "report", "complaint", "issue", "problem", "damaged", "blocked", "dark", "dirty",
  "गड्ढा", "कचरा", "पाणी", "पानी", "नाली", "सड़क", "रस्ता", "तक्रार", "शिकायत"
];

const CONFIRM_PHRASES = new Set([
  "yes", "confirm", "submit", "ok", "okay", "yes submit", "submit it", "go ahead",
  "please submit", "confirm and submit", "haan", "ha", "हाँ", "हो", "होय", "सबमिट करें"
]);

const CANCEL_PHRASES = new Set([
  "cancel", "stop", "nevermind", "discard", "no", "don't submit", "मत करो", "रद्द", "नको"
]);

const STATUS_LOCALIZED = {
  en: {
    Pending: "Pending review",
    "Under Review": "Under review by officials",
    Assigned: "Assigned to department",
    "In Progress": "Fieldwork in progress",
    Resolved: "Resolved",
    Rejected: "Rejected"
  },
  hi: {
    Pending: "समीक्षा के लिए लंबित",
    "Under Review": "अधिकारियों द्वारा समीक्षाधीन",
    Assigned: "विभाग को सौंपा गया",
    "In Progress": "कार्य प्रगति पर है",
    Resolved: "समाधान हो गया",
    Rejected: "अस्वीकृत"
  },
  mr: {
    Pending: "तपासणीसाठी प्रलंबित",
    "Under Review": "अधिकाऱ्यांकडून तपासणी सुरू",
    Assigned: "संबंधित विभागाकडे सोपवले",
    "In Progress": "काम प्रगतिपथावर आहे",
    Resolved: "निराकरण झाले",
    Rejected: "नाकारले"
  }
};

function detectLanguage(text = "", preference = "auto") {
  if (preference && ["en", "hi", "mr"].includes(preference)) {
    return preference;
  }
  const lower = String(text || "").toLowerCase();
  const hasDevanagari = /[\u0900-\u097F]/.test(lower);

  const mrHits = MARATHI_WORDS.filter((w) => lower.includes(w)).length;
  const hiHits = HINDI_WORDS.filter((w) => lower.includes(w)).length;

  // Unique Marathi markers (ळ character, आहेत/नाही/करा/माझी/तक्रार)
  if (/ळ/.test(lower) || mrHits > hiHits) return "mr";
  if (hasDevanagari || hiHits > 0) return "hi";
  return "en";
}

function isComplexComplaint(text = "", draft = null) {
  const lower = String(text || "").toLowerCase();
  const wordCount = lower.trim().split(/\s+/).filter(Boolean).length;
  const matchedCategories = COMPLAINT_KEYWORDS.filter((k) => lower.includes(k)).length;
  const complexitySignals = [
    "multiple", "several", "hazardous", "electrocution", "collapse", "flooding",
    "emergency", "hospital", "school", "since months", "repeated", "urgent", "legal"
  ].some((k) => lower.includes(k));

  return wordCount > 45 || matchedCategories >= 3 || complexitySignals || Boolean(draft?.active && wordCount > 35);
}

function classifyIntent({ message, hasImage, trackingId, activeDraft }) {
  const lower = String(message || "").toLowerCase().trim();
  const normalizedPhrase = lower.replace(/[.!?।]+$/g, "").trim();

  if (hasImage) return "image_analysis";
  if (trackingId) return "track_issue";
  if (MY_ISSUES_KEYWORDS.some((k) => lower.includes(k))) return "my_issues";
  if (RESEARCH_KEYWORDS.some((k) => lower.includes(k))) return "research";

  if (activeDraft?.active && activeDraft?.awaitingConfirmation) {
    if (CONFIRM_PHRASES.has(normalizedPhrase)) return "confirm_complaint";
    if (CANCEL_PHRASES.has(normalizedPhrase)) return "cancel_complaint";
  }

  const asksTrackingHelp =
    /\b(how to track|track a complaint|track complaint|tracking id)\b/i.test(lower) &&
    !activeDraft?.active;
  if (asksTrackingHelp) return "general";

  if (activeDraft?.active || COMPLAINT_KEYWORDS.some((k) => lower.includes(k))) {
    return "report_issue";
  }

  return "general";
}

/**
 * Selects provider route matching CivicPulse's hybrid routing table:
 * - Image -> Gemini
 * - Latest govt rules/schemes -> Tavily + Gemini (fallback NVIDIA)
 * - Marathi chatbot -> Gemini (fallback NVIDIA)
 * - Complex complaint -> Gemini (fallback NVIDIA)
 * - Normal complaint / priority / general -> NVIDIA Nemotron 3 Ultra (fallback Gemini)
 */
function selectRoutePlan({ intent, language, complex }) {
  if (intent === "image_analysis") {
    return { primary: "gemini", fallback: null, useTavily: false, reason: "image" };
  }
  if (intent === "research") {
    return { primary: "gemini", fallback: "nvidia", useTavily: true, reason: "research" };
  }
  if (language === "mr") {
    return { primary: "gemini", fallback: "nvidia", useTavily: false, reason: "marathi" };
  }
  if (complex && (intent === "report_issue" || intent === "general")) {
    return { primary: "gemini", fallback: "nvidia", useTavily: false, reason: "complex" };
  }
  return { primary: "nvidia", fallback: "gemini", useTavily: false, reason: "primary_default" };
}

function sanitizeCategory(val) {
  if (!val || typeof val !== "string") return "";
  const matched = ISSUE_CATEGORIES.find(
    (c) => c.toLowerCase() === val.trim().toLowerCase()
  );
  return matched || "";
}

function sanitizePriority(val, fallback = "Medium") {
  if (!val || typeof val !== "string") return fallback;
  const matched = ISSUE_PRIORITIES.find(
    (p) => p.toLowerCase() === val.trim().toLowerCase()
  );
  return matched || fallback;
}

function mergeDraft(existingDraft = {}, update = {}, fallbackText = "", user = null) {
  const next = {
    active: Boolean(existingDraft.active || update.isComplaint),
    title: existingDraft.title || "",
    category: existingDraft.category || "",
    priority: existingDraft.priority || "Medium",
    location: existingDraft.location || "",
    ward: existingDraft.ward || user?.ward || "",
    description: existingDraft.description || "",
    imageUrl: existingDraft.imageUrl || "",
    departmentId: existingDraft.departmentId || null,
    departmentName: existingDraft.departmentName || "",
    submissionKey: existingDraft.submissionKey || "",
    awaitingConfirmation: Boolean(existingDraft.awaitingConfirmation)
  };

  if (update.title && String(update.title).trim().length >= 3) {
    next.title = String(update.title).trim().slice(0, 160);
  }
  const cat = sanitizeCategory(update.category);
  if (cat) next.category = cat;

  if (update.priority) {
    next.priority = sanitizePriority(update.priority, next.priority);
  }
  if (update.location && String(update.location).trim()) {
    next.location = String(update.location).trim().slice(0, 200);
  }
  if (update.ward && String(update.ward).trim()) {
    next.ward = String(update.ward).trim().slice(0, 80);
  }
  if (update.description && String(update.description).trim().length >= 10) {
    next.description = String(update.description).trim().slice(0, 2000);
  } else if (next.active && !next.description && String(fallbackText || "").trim().length >= 10) {
    next.description = String(fallbackText).trim().slice(0, 2000);
  }

  return next;
}

function isDraftReady(draft) {
  return Boolean(
    draft?.active &&
      draft.title?.trim().length >= 3 &&
      ISSUE_CATEGORIES.includes(draft.category) &&
      draft.location?.trim().length >= 2 &&
      draft.description?.trim().length >= 10
  );
}

function localizedStrings(lang) {
  const dict = {
    en: {
      signInForHistory: "Please sign in first so I can safely show your personal complaint history.",
      signInToSubmit: "Your complaint preview is ready! Please sign in to submit it and get your tracking ID.",
      draftCancelled: "No problem — I cleared that complaint draft. Let me know anytime if you'd like to start over.",
      noComplaints: "You haven't submitted any complaints yet. Tell me what's wrong in your area and I can help you file one!",
      notFoundTracking: (id) => `I couldn't find any complaint with tracking ID ${id}. Please double-check the ID and try again.`,
      submittedSuccess: (issue) =>
        `Your complaint is registered! Tracking ID: ${issue.trackingId} (${issue.category}, ${issue.priority} priority${
          issue.department ? `, routed to ${issue.department.name}` : ""
        }).`,
      aiUnavailable:
        "I'm having trouble connecting to my AI assistant service right now. You can still submit a complaint directly via Report Issue or enter a CP-YYYY-XXXX tracking ID here."
    },
    hi: {
      signInForHistory: "आपकी व्यक्तिगत शिकायतें दिखाने के लिए कृपया पहले साइन इन करें।",
      signInToSubmit: "आपकी शिकायत का विवरण तैयार है! इसे सबमिट करने और ट्रैकिंग आईडी पाने के लिए कृपया साइन इन करें।",
      draftCancelled: "ठीक है, मैंने शिकायत का ड्राफ्ट रद्द कर दिया है। अगर फिर से दर्ज करना हो तो बताएं।",
      noComplaints: "आपने अभी तक कोई शिकायत दर्ज नहीं की है। अपने क्षेत्र की समस्या बताएं, मैं दर्ज करने में मदद करूँगा!",
      notFoundTracking: (id) => `मुझे ट्रैकिंग आईडी ${id} से कोई शिकायत नहीं मिली। कृपया आईडी दोबारा जांचें।`,
      submittedSuccess: (issue) =>
        `आपकी शिकायत दर्ज हो गई है! ट्रैकिंग आईडी: ${issue.trackingId} (${issue.category}, ${issue.priority} प्राथमिकता${
          issue.department ? `, ${issue.department.name} को भेजा गया` : ""
        })।`,
      aiUnavailable:
        "अभी AI सेवा से जुड़ने में समस्या आ रही है। आप फिर भी 'Report Issue' से शिकायत दर्ज कर सकते हैं या यहाँ CP-YYYY-XXXX ट्रैकिंग आईडी भेजकर स्थिति देख सकते हैं।"
    },
    mr: {
      signInForHistory: "तुमच्या वैयक्तिक तक्रारी पाहण्यासाठी कृपया आधी साइन इन करा.",
      signInToSubmit: "तुमच्या तक्रारीचा मसुदा तयार आहे! तक्रार नोंदवण्यासाठी आणि ट्रॅकिंग आयडी मिळवण्यासाठी कृपया साइन इन करा.",
      draftCancelled: "ठीक आहे, मी हा तक्रारीचा मसुदा रद्द केला आहे. पुन्हा नोंदवायची असल्यास मला सांगा.",
      noComplaints: "तुम्ही अद्याप कोणतीही तक्रार नोंदवलेली नाही. तुमच्या परिसरातील समस्या सांगा, मी नोंदवायला मदत करेन!",
      notFoundTracking: (id) => `मला ${id} या ट्रॅकिंग आयडीची कोणतीही तक्रार सापडली नाही. कृपया आयडी तपासा.`,
      submittedSuccess: (issue) =>
        `तुमची तक्रार यशस्वीरित्या नोंदवली गेली आहे! ट्रॅकिंग आयडी: ${issue.trackingId} (${issue.category}, ${issue.priority} प्राधान्य${
          issue.department ? `, ${issue.department.name} विभागाकडे पाठवली` : ""
        }).`,
      aiUnavailable:
        "सध्या AI सेवेशी संपर्क साधण्यात अडचण येत आहे. तुम्ही थेट 'Report Issue' मधून तक्रार नोंदवू शकता किंवा येथे CP-YYYY-XXXX आयडी टाकून स्थिती तपासू शकता."
    }
  };
  return dict[lang] || dict.en;
}

function buildDeterministicTrackingReply(issue, lang) {
  const statusMap = STATUS_LOCALIZED[lang] || STATUS_LOCALIZED.en;
  const statusText = statusMap[issue.status] || issue.status;
  const deptText = issue.department ? issue.department.name : (lang === "mr" ? "अद्याप नेमलेला नाही" : lang === "hi" ? "अभी आवंटित नहीं" : "Not yet assigned");

  if (lang === "mr") {
    return `${issue.trackingId} (${issue.title}) ची सध्याची स्थिती "${statusText}" आहे. विभाग: ${deptText}, ठिकाण: ${issue.location}.${
      issue.resolutionNote ? ` नोंद: ${issue.resolutionNote}` : ""
    }`;
  }
  if (lang === "hi") {
    return `${issue.trackingId} (${issue.title}) की वर्तमान स्थिति "${statusText}" है। विभाग: ${deptText}, स्थान: ${issue.location}।${
      issue.resolutionNote ? ` टिप्पणी: ${issue.resolutionNote}` : ""
    }`;
  }
  return `${issue.trackingId} ("${issue.title}") is currently ${statusText}. Department: ${deptText} · Location: ${issue.location}.${
    issue.resolutionNote ? ` Note: ${issue.resolutionNote}` : ""
  }`;
}

function buildDeterministicMyIssuesReply(summary, lang) {
  const statusMap = STATUS_LOCALIZED[lang] || STATUS_LOCALIZED.en;
  const lines = summary.items.map(
    (i) => `• ${i.trackingId} — ${i.title} (${statusMap[i.status] || i.status})`
  );
  if (lang === "mr") {
    return `तुमच्या एकूण ${summary.total} तक्रारी आहेत. अलीकडील तक्रारी:\n${lines.join("\n")}`;
  }
  if (lang === "hi") {
    return `आपकी कुल ${summary.total} शिकायतें हैं। हाल की शिकायतें:\n${lines.join("\n")}`;
  }
  return `You have ${summary.total} complaint(s) on record. Most recent:\n${lines.join("\n")}`;
}

function sanitizePublicReply(text) {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/\b(nvidia|nemotron|gemini|tavily|openai)\b/gi, "Sarthi")
    .trim()
    .slice(0, 2200);
}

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
 * Analyzes an uploaded civic issue image via Google Gemini Vision and validates
 * category & priority strictly against CivicPulse enums.
 */
async function analyzeComplaintImage({ file, language = "auto", hint = "" }, deps = {}) {
  if (!file) {
    throw new AppError("Please upload a JPEG, PNG, WebP, or GIF image to analyze.", 400);
  }

  let buffer = file.buffer;
  if (!buffer && file.path) {
    buffer = fs.readFileSync(path.resolve(file.path));
  }
  if (!buffer) {
    throw new AppError("Uploaded image data could not be read.", 400);
  }

  const resolvedLang = detectLanguage(hint, language);
  const systemPrompt = buildImageAnalysisPrompt(resolvedLang, hint);
  const geminiFn = deps.callGemini || callGemini;

  let result;
  try {
    result = await geminiFn(
      {
        systemPrompt,
        messages: [
          {
            role: "user",
            content: hint
              ? `Analyze this civic issue photo. Additional note: ${hint}`
              : "Analyze this civic issue photo based strictly on visible evidence."
          }
        ],
        image: {
          mimeType: file.mimetype || "image/jpeg",
          base64: buffer.toString("base64")
        },
        jsonMode: true,
        maxTokens: 500
      },
      deps.geminiDeps
    );
  } catch {
    throw new AppError(
      "Photo analysis is temporarily unavailable. You can still enter the complaint details manually.",
      503
    );
  }

  const parsed = result.json || parseJsonObject(result.text);
  if (!parsed || typeof parsed !== "object") {
    throw new AppError("Could not structure visual analysis for this image. You can still fill the form manually.", 502);
  }

  const category = sanitizeCategory(parsed.category) || "Other";
  const priority = sanitizePriority(parsed.priority, "Medium");
  const confidence = ["High", "Medium", "Low"].includes(parsed.confidence)
    ? parsed.confidence
    : "Medium";

  const suggestedDepartment = await (deps.resolveSuggestedDepartment || civicTools.resolveSuggestedDepartment)(category);

  return {
    isCivicIssue: parsed.isCivicIssue !== false,
    issueType: String(parsed.issueType || "Civic Issue").trim().slice(0, 80),
    title: String(parsed.title || "Civic issue reported via photo").trim().slice(0, 160),
    category,
    priority,
    description: String(parsed.description || "Civic issue visible in attached photo.").trim().slice(0, 1500),
    confidence,
    visibleEvidence: Array.isArray(parsed.visibleEvidence)
      ? parsed.visibleEvidence.slice(0, 4).map((e) => String(e).slice(0, 140))
      : [],
    imageUrl: file.filename ? `/uploads/${file.filename}` : "",
    suggestedDepartment,
    meta: { provider: result.provider, language: resolvedLang }
  };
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
  let activeDraft = conversation?.complaintDraft ? { ...conversation.complaintDraft.toObject?.() || conversation.complaintDraft } : {};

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

  const userTurnText = trimmedMessage || (imageAnalysis ? `Uploaded photo: ${imageAnalysis.issueType}` : "");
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
