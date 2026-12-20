const {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES
} = require("../../constants/issueWorkflow");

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
  const deptText = issue.department
    ? issue.department.name
    : lang === "mr"
    ? "अद्याप नेमलेला नाही"
    : lang === "hi"
    ? "अभी आवंटित नहीं"
    : "Not yet assigned";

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

module.exports = {
  sanitizeCategory,
  sanitizePriority,
  mergeDraft,
  isDraftReady,
  localizedStrings,
  buildDeterministicTrackingReply,
  buildDeterministicMyIssuesReply,
  sanitizePublicReply
};
