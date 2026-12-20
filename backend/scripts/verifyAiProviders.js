/**
 * Live diagnostic verifier for CivicPulse2 AI providers (NVIDIA, Gemini, Tavily).
 * Loads backend/.env via backend/src/config/env.js identically to the Express server.
 * Never prints API keys or raw credentials.
 */
const env = require("../src/config/env");
const { callNvidiaChat } = require("../src/services/ai/providers/nvidiaProvider");
const { callGemini } = require("../src/services/ai/providers/geminiProvider");
const { searchTavily } = require("../src/services/ai/providers/tavilyProvider");

function checkEnvPresence() {
  return {
    NVIDIA_API_KEY: Boolean(env.NVIDIA_API_KEY),
    GEMINI_API_KEY: Boolean(env.GEMINI_API_KEY),
    TAVILY_API_KEY: Boolean(env.TAVILY_API_KEY),
    NVIDIA_BASE_URL: env.NVIDIA_BASE_URL,
    NVIDIA_MODEL: env.NVIDIA_MODEL,
    NVIDIA_FALLBACK_MODEL: env.NVIDIA_FALLBACK_MODEL,
    GEMINI_MODEL: env.GEMINI_MODEL,
    GEMINI_FALLBACK_MODEL: env.GEMINI_FALLBACK_MODEL
  };
}

async function runProviderCheck(name, fn) {
  const startedAt = Date.now();
  try {
    const res = await fn();
    return {
      name,
      status: "SUCCESS",
      httpStatus: res.httpStatus || 200,
      model: res.model || null,
      latencyMs: Date.now() - startedAt,
      preview: res.text
        ? res.text.slice(0, 60)
        : Array.isArray(res.results)
        ? `${res.results.length} search result(s)`
        : "OK"
    };
  } catch (err) {
    return {
      name,
      status: "FAILED",
      httpStatus: err.status || null,
      category: err.category || "unknown",
      code: err.code || "ERROR",
      latencyMs: Date.now() - startedAt,
      message: err.message
    };
  }
}

async function main() {
  const cfg = checkEnvPresence();
  console.log("Environment Config Check (from backend/.env via config/env.js):");
  console.log(JSON.stringify(cfg, null, 2));
  console.log("");

  const results = await Promise.all([
    runProviderCheck("NVIDIA", () =>
      callNvidiaChat({
        messages: [{ role: "user", content: "Reply with exactly: OK" }],
        maxTokens: 512,
        temperature: 0,
        maxRetries: 0
      })
    ),
    runProviderCheck("Gemini", () =>
      callGemini({
        messages: [{ role: "user", content: "Reply with exactly: OK" }],
        maxTokens: 256,
        temperature: 0,
        maxRetries: 0
      })
    ),
    runProviderCheck("Tavily", () =>
      searchTavily({
        query: "Swachh Bharat Mission waste segregation rules India",
        searchDepth: "basic",
        maxResults: 1
      })
    )
  ]);

  for (const r of results) {
    console.log(`${r.name}: ${r.status}`);
    console.log(JSON.stringify(r));
  }

  const allPassed = results.every((r) => r.status === "SUCCESS");
  console.log(`\nIndependent Verification: ${allPassed ? "ALL 3 PROVIDERS OPERATIONAL" : "ONE OR MORE FAILED"}`);
  process.exit(allPassed ? 0 : 1);
}

main();
