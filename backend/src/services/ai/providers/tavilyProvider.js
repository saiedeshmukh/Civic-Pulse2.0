const env = require("../../../config/env");
const { AiProviderError } = require("./nvidiaProvider");

/**
 * Tavily Search API client for verified government schemes, municipal policies,
 * and up-to-date public civic guidance.
 */
async function searchTavily(
  {
    query,
    searchDepth = "basic",
    maxResults = 4,
    timeoutMs = env.AI_TIMEOUT_MS
  },
  deps = {}
) {
  const apiKey = deps.apiKey ?? env.TAVILY_API_KEY;
  const fetchFn = deps.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new AiProviderError("Tavily provider is not configured.", {
      provider: "tavily",
      code: "NOT_CONFIGURED",
      status: 503,
      retryable: false
    });
  }

  const cleanQuery = String(query || "").trim().slice(0, 350);
  if (!cleanQuery) {
    return { provider: "tavily", results: [] };
  }

  try {
    const res = await fetchFn("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        query: cleanQuery,
        search_depth: searchDepth,
        max_results: maxResults,
        include_answer: false
      }),
      signal: AbortSignal.timeout(timeoutMs)
    });

    if (!res.ok) {
      throw new AiProviderError(`Tavily API returned status ${res.status}`, {
        provider: "tavily",
        code: `HTTP_${res.status}`,
        status: res.status,
        retryable: res.status >= 500 || res.status === 429
      });
    }

    const data = await res.json();
    const results = Array.isArray(data?.results)
      ? data.results.slice(0, maxResults).map((r) => ({
          title: String(r?.title || "").slice(0, 140),
          url: String(r?.url || ""),
          content: String(r?.content || "").slice(0, 500)
        }))
      : [];

    return {
      provider: "tavily",
      results
    };
  } catch (err) {
    if (err instanceof AiProviderError) throw err;
    const isAbort = err?.name === "TimeoutError" || err?.name === "AbortError";
    throw new AiProviderError(
      isAbort ? "Tavily search timed out" : err.message || "Tavily search failed",
      {
        provider: "tavily",
        code: isAbort ? "TIMEOUT" : "NETWORK_ERROR",
        status: isAbort ? 504 : 502,
        retryable: true
      }
    );
  }
}

module.exports = { searchTavily };
