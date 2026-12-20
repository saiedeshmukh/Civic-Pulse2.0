const env = require("../../../config/env");

class AiProviderError extends Error {
  constructor(
    message,
    {
      provider,
      code = "PROVIDER_ERROR",
      category = "provider_error",
      status = 502,
      retryable = true
    } = {}
  ) {
    super(message);
    this.name = "AiProviderError";
    this.provider = provider;
    this.code = code;
    this.category = category;
    this.status = status;
    this.retryable = retryable;
  }
}

function redactSecret(text = "", secrets = []) {
  let out = String(text || "");
  for (const s of secrets) {
    if (s && typeof s === "string" && s.length > 6) {
      out = out.split(s).join("[REDACTED]");
    }
  }
  return out;
}

function classifyHttpFailure(status, detail = "") {
  const lower = String(detail || "").toLowerCase();
  if (status === 401 || status === 403 || /invalid api key|unauthorized|permission denied|api key not valid/i.test(lower)) {
    return { code: "INVALID_KEY", category: "invalid_key", retryable: false };
  }
  if (status === 429 || /quota|rate limit|resource exhausted/i.test(lower)) {
    return { code: "QUOTA_LIMIT", category: "quota_limit", retryable: true };
  }
  if (
    status === 404 ||
    (status === 400 && /degraded|model|not found|no longer available|unsupported/i.test(lower))
  ) {
    return { code: "MODEL_OR_FUNCTION_ERROR", category: "incorrect_model", retryable: false };
  }
  if (status >= 400 && status < 500) {
    return { code: `HTTP_${status}`, category: "endpoint_error", retryable: false };
  }
  return { code: `HTTP_${status}`, category: "endpoint_error", retryable: true };
}

async function readSafeErrorDetail(res, secrets = []) {
  try {
    const raw = await res.text();
    if (!raw) return "";
    try {
      const parsed = JSON.parse(raw);
      const msg =
        parsed?.error?.message ||
        parsed?.detail ||
        parsed?.message ||
        parsed?.title ||
        raw;
      return redactSecret(String(msg), secrets).slice(0, 260);
    } catch {
      return redactSecret(raw, secrets).slice(0, 260);
    }
  } catch {
    return "";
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

async function requestNvidiaSingle(
  {
    apiKey,
    baseUrl,
    model,
    messages,
    temperature,
    maxTokens,
    jsonMode,
    timeoutMs,
    maxRetries,
    fetchFn
  }
) {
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
        const detail = typeof res.text === "function" ? await readSafeErrorDetail(res, [apiKey]) : "";
        const classified = classifyHttpFailure(res.status, detail);
        throw new AiProviderError(
          detail ? `NVIDIA API (${res.status}): ${detail}` : `NVIDIA API returned status ${res.status}`,
          {
            provider: "nvidia",
            code: classified.code,
            category: classified.category,
            status: res.status,
            retryable: classified.retryable
          }
        );
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== "string") {
        throw new AiProviderError("NVIDIA returned an empty completion.", {
          provider: "nvidia",
          code: "EMPTY_RESPONSE",
          category: "endpoint_error",
          status: 502,
          retryable: true
        });
      }

      return {
        provider: "nvidia",
        model,
        httpStatus: res.status,
        text: content.trim(),
        json: jsonMode ? parseJsonObject(content) : null
      };
    } catch (err) {
      const isAbort = err?.name === "TimeoutError" || err?.name === "AbortError";
      const wrapped =
        err instanceof AiProviderError
          ? err
          : new AiProviderError(
              isAbort ? "NVIDIA request timed out" : redactSecret(err.message || "NVIDIA request failed", [apiKey]),
              {
                provider: "nvidia",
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
 * NVIDIA NIM provider client targeting Nemotron 3 Ultra with automatic fallback
 * to a healthy Nemotron model if the primary function is degraded/unavailable.
 */
async function callNvidiaChat(
  {
    messages,
    temperature = 0.35,
    maxTokens = 1000,
    jsonMode = false,
    timeoutMs = env.AI_TIMEOUT_MS,
    maxRetries = env.AI_MAX_RETRIES
  },
  deps = {}
) {
  const apiKey = deps.apiKey ?? env.NVIDIA_API_KEY;
  const baseUrl = (deps.baseUrl ?? env.NVIDIA_BASE_URL).replace(/\/+$/, "");
  const primaryModel = deps.model ?? env.NVIDIA_MODEL;
  const fallbackModel =
    deps.fallbackModel !== undefined ? deps.fallbackModel : env.NVIDIA_FALLBACK_MODEL;
  const fetchFn = deps.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new AiProviderError("NVIDIA provider is not configured.", {
      provider: "nvidia",
      code: "NOT_CONFIGURED",
      category: "missing_key",
      status: 503,
      retryable: false
    });
  }

  try {
    return await requestNvidiaSingle({
      apiKey,
      baseUrl,
      model: primaryModel,
      messages,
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

    return requestNvidiaSingle({
      apiKey,
      baseUrl,
      model: fallbackModel,
      messages,
      temperature,
      maxTokens,
      jsonMode,
      timeoutMs,
      maxRetries: 0,
      fetchFn
    });
  }
}

module.exports = {
  callNvidiaChat,
  AiProviderError,
  parseJsonObject,
  classifyHttpFailure,
  readSafeErrorDetail,
  redactSecret
};
