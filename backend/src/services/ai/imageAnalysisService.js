const fs = require("fs");
const path = require("path");
const { parseJsonObject } = require("./providers/nvidiaProvider");
const { callGemini } = require("./providers/geminiProvider");
const { buildImageAnalysisPrompt } = require("./prompts");
const civicTools = require("./civicTools");
const { AppError } = require("../../middleware/errorHandler");
const { detectLanguage } = require("./intentLanguage");
const { sanitizeCategory, sanitizePriority } = require("./draftWorkflow");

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
    throw new AppError(
      "Could not structure visual analysis for this image. You can still fill the form manually.",
      502
    );
  }

  const category = sanitizeCategory(parsed.category) || "Other";
  const priority = sanitizePriority(parsed.priority, "Medium");
  const confidence = ["High", "Medium", "Low"].includes(parsed.confidence)
    ? parsed.confidence
    : "Medium";

  const suggestedDepartment = await (
    deps.resolveSuggestedDepartment || civicTools.resolveSuggestedDepartment
  )(category);

  return {
    isCivicIssue: parsed.isCivicIssue !== false,
    issueType: String(parsed.issueType || "Civic Issue").trim().slice(0, 80),
    title: String(parsed.title || "Civic issue reported via photo").trim().slice(0, 160),
    category,
    priority,
    description: String(parsed.description || "Civic issue visible in attached photo.")
      .trim()
      .slice(0, 1500),
    confidence,
    visibleEvidence: Array.isArray(parsed.visibleEvidence)
      ? parsed.visibleEvidence.slice(0, 4).map((e) => String(e).slice(0, 140))
      : [],
    imageUrl: file.filename ? `/uploads/${file.filename}` : "",
    suggestedDepartment,
    meta: { provider: result.provider, language: resolvedLang }
  };
}

module.exports = { analyzeComplaintImage };
