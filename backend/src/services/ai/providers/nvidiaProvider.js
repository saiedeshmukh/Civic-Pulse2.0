const env = require("../../../config/env");

class AiProviderError extends Error {
  constructor(message, { provider, code = "PROVIDER_ERROR", status = 502, retryable = true } = {}) {
    super(message);
    this.name = "AiProviderError";
    this.provider = provider;
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

function parseJsonObject(rawText) {
  if (!rawText || typeof rawText !== "string") return null;
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * NVIDIA NIM provider client targeting Nemotron 3 Ultra (primary text & classification engine).
 */
async function callNvidiaChat(
  {
    messages,
    temperature = 0.35,
    maxTokens = 700,
    jsonMode = false,
    timeoutMs = env.AI_TIMEOUT_MS,
    maxRetries = env.AI_MAX_RETRIES
  },
  deps = {}
) {
  const apiKey = deps.apiKey ?? env.NVIDIA_API_KEY;
  const baseUrl = (deps.baseUrl ?? env.NVIDIA_BASE_URL).replace(/\/+$/, "");
  const model = deps.model ?? env.NVIDIA_MODEL;
  const fetchFn = deps.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new AiProviderError("NVIDIA provider is not configured.", {
      provider: "nvidia",
      code: "NOT_CONFIGURED",
      status: 503,
      retryable: false
    });
  }

  let lastErr = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const body = {
        model,
        messages,
        temperature,
        max_tokens: maxTokens
      };
      if (jsonMode) {
        body.response_format = { type: "json_object" };
      }

      const res = await fetchFn(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500;
        throw new AiProviderError(`NVIDIA API returned status ${res.status}`, {
          provider: "nvidia",
          code: `HTTP_${res.status}`,
          status: res.status,
          retryable
        });
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== "string") {
        throw new AiProviderError("NVIDIA returned an empty completion.", {
          provider: "nvidia",
          code: "EMPTY_RESPONSE",
          status: 502,
          retryable: true
        });
      }

      return {
        provider: "nvidia",
        model,
        text: content.trim(),
        json: jsonMode ? parseJsonObject(content) : null
      };
    } catch (err) {
      const isAbort = err?.name === "TimeoutError" || err?.name === "AbortError";
      const wrapped =
        err instanceof AiProviderError
          ? err
          : new AiProviderError(isAbort ? "NVIDIA request timed out" : err.message || "NVIDIA request failed", {
              provider: "nvidia",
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

module.exports = { callNvidiaChat, AiProviderError, parseJsonObject };
