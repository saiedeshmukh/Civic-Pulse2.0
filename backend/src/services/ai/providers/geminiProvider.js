const env = require("../../../config/env");
const {
  AiProviderError,
  parseJsonObject,
  classifyHttpFailure,
  readSafeErrorDetail,
  redactSecret
} = require("./nvidiaProvider");

async function requestGeminiSingle(
  {
    apiKey,
    model,
    contents,
    systemPrompt,
    temperature,
    maxTokens,
    jsonMode,
    timeoutMs,
    maxRetries,
    fetchFn
  }
) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  let lastErr = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const payload = {
        contents,
        generationConfig: {
          temperature,
          maxOutputTokens: Math.max(256, Number(maxTokens) || 800)
        }
      };

      if (systemPrompt) {
        payload.systemInstruction = {
          parts: [{ text: systemPrompt }]
        };
      }
      if (jsonMode) {
        payload.generationConfig.responseMimeType = "application/json";
      }

      const res = await fetchFn(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (!res.ok) {
        const detail = typeof res.text === "function" ? await readSafeErrorDetail(res, [apiKey]) : "";
        const classified = classifyHttpFailure(res.status, detail);
        throw new AiProviderError(
          detail ? `Gemini API (${res.status}): ${detail}` : `Gemini API returned status ${res.status}`,
          {
            provider: "gemini",
            code: classified.code,
            category: classified.category,
            status: res.status,
            retryable: classified.retryable
          }
        );
      }

      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts
        .map((p) => p?.text || "")
        .join("")
        .trim();

      if (!text) {
        throw new AiProviderError("Gemini returned an empty response.", {
          provider: "gemini",
          code: "EMPTY_RESPONSE",
          category: "endpoint_error",
          status: 502,
          retryable: true
        });
      }

      return {
        provider: "gemini",
        model,
        httpStatus: res.status,
        text,
        json: jsonMode ? parseJsonObject(text) : null
      };
    } catch (err) {
      const isAbort = err?.name === "TimeoutError" || err?.name === "AbortError";
      const wrapped =
        err instanceof AiProviderError
          ? err
          : new AiProviderError(
              isAbort ? "Gemini request timed out" : redactSecret(err.message || "Gemini request failed", [apiKey]),
              {
                provider: "gemini",
                code: isAbort ? "TIMEOUT" : "NETWORK_ERROR",
                category: "network_failure",
                status: isAbort ? 504 : 502,
                retryable: true
              }
            );
      lastErr = wrapped;
      if (!wrapped.retryable || attempt >= maxRetries) {
        throw wrapped;
      }
    }
  }

  throw lastErr;
}

/**
 * Google Gemini REST client used for multimodal image inspection,
 * Marathi/complex reasoning, Tavily synthesis, and primary-engine fallback.
 */
async function callGemini(
  {
    systemPrompt = "",
    messages = [],
    image = null,
    temperature = 0.35,
    maxTokens = 800,
    jsonMode = false,
    timeoutMs = env.AI_TIMEOUT_MS,
    maxRetries = env.AI_MAX_RETRIES
  },
  deps = {}
) {
  const apiKey = deps.apiKey ?? env.GEMINI_API_KEY;
  const primaryModel = deps.model ?? env.GEMINI_MODEL;
  const fallbackModel =
    deps.fallbackModel !== undefined ? deps.fallbackModel : env.GEMINI_FALLBACK_MODEL;
  const fetchFn = deps.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new AiProviderError("Gemini provider is not configured.", {
      provider: "gemini",
      code: "NOT_CONFIGURED",
      category: "missing_key",
      status: 503,
      retryable: false
    });
  }

  const contents = messages.map((msg, idx) => {
    const parts = [];
    if (msg.content) {
      parts.push({ text: String(msg.content) });
    }
    if (image && idx === messages.length - 1 && msg.role === "user") {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.base64
        }
      });
    }
    return {
      role: msg.role === "assistant" ? "model" : "user",
      parts
    };
  });

  if (contents.length === 0 && image) {
    contents.push({
      role: "user",
      parts: [
        { text: "Inspect this civic issue image." },
        { inlineData: { mimeType: image.mimeType, data: image.base64 } }
      ]
    });
  }

  try {
    return await requestGeminiSingle({
      apiKey,
      model: primaryModel,
      contents,
      systemPrompt,
      temperature,
      maxTokens,
      jsonMode,
      timeoutMs,
      maxRetries,
      fetchFn
    });
  } catch (err) {
    const canTryFallback =
      Boolean(fallbackModel) &&
      fallbackModel !== primaryModel &&
      err?.category !== "invalid_key" &&
      err?.category !== "missing_key";

    if (!canTryFallback) {
      throw err;
    }

    return requestGeminiSingle({
      apiKey,
      model: fallbackModel,
      contents,
      systemPrompt,
      temperature,
      maxTokens,
      jsonMode,
      timeoutMs,
      maxRetries: 0,
      fetchFn
    });
  }
}

module.exports = { callGemini };
