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

/**
 * Detects English, Hindi, or Marathi from user text or explicit language preference.
 */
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

/**
 * Identifies multi-issue or hazardous complaints requiring deeper reasoning.
 */
function isComplexComplaint(text = "", draft = null) {
  const lower = String(text || "").toLowerCase();
  const wordCount = lower.trim().split(/\s+/).filter(Boolean).length;
  const matchedCategories = COMPLAINT_KEYWORDS.filter((k) => lower.includes(k)).length;
  const complexitySignals = [
    "multiple", "several", "hazardous", "electrocution", "collapse", "flooding",
    "emergency", "hospital", "school", "since months", "repeated", "urgent", "legal"
  ].some((k) => lower.includes(k));

  return (
    wordCount > 45 ||
    matchedCategories >= 3 ||
    complexitySignals ||
    Boolean(draft?.active && wordCount > 35)
  );
}

/**
 * Classifies citizen chat intent before provider routing or DB lookup.
 */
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
 * Selects provider route matching CivicPulse's hybrid routing matrix:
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

module.exports = {
  detectLanguage,
  isComplexComplaint,
  classifyIntent,
  selectRoutePlan
};
