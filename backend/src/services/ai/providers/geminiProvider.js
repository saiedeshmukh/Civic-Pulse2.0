const env = require("../../../config/env");
const { AiProviderError, parseJsonObject } = require("./nvidiaProvider");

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
  const model = deps.model ?? env.GEMINI_MODEL;
  const fetchFn = deps.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new AiProviderError("Gemini provider is not configured.", {
      provider: "gemini",
      code: "NOT_CONFIGURED",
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
          maxOutputTokens: maxTokens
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
        const retryable = res.status === 429 || res.status >= 500;
        throw new AiProviderError(`Gemini API returned status ${res.status}`, {
          provider: "gemini",
          code: `HTTP_${res.status}`,
          status: res.status,
          retryable
        });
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
          status: 502,
          retryable: true
        });
      }

      return {
        provider: "gemini",
        model,
        text,
        json: jsonMode ? parseJsonObject(text) : null
      };
    } catch (err) {
      const isAbort = err?.name === "TimeoutError" || err?.name === "AbortError";
      const wrapped =
        err instanceof AiProviderError
          ? err
          : new AiProviderError(isAbort ? "Gemini request timed out" : err.message || "Gemini request failed", {
              provider: "gemini",
              code: isAbort ? "TIMEOUT" : "NETWORK_ERROR",
              status: isAbort ? 504 : 502,
              retryable: true
            });
      lastErr = wrapped;
      if (!wrapped.retryable || attempt >= maxRetries) {
        throw wrapped;
      }
    }
  }

  throw lastErr;
}

module.exports = { callGemini };
