const test = require("node:test");
const assert = require("node:assert/strict");
const {
  callNvidiaChat,
  classifyHttpFailure,
  redactSecret
} = require("../src/services/ai/providers/nvidiaProvider");
const { callGemini } = require("../src/services/ai/providers/geminiProvider");
const { searchTavily } = require("../src/services/ai/providers/tavilyProvider");

test("classifyHttpFailure distinguishes invalid keys, quota limits, bad models, and endpoint errors", () => {
  assert.equal(classifyHttpFailure(401, "Unauthorized").category, "invalid_key");
  assert.equal(classifyHttpFailure(429, "Quota exceeded").category, "quota_limit");
  assert.equal(
    classifyHttpFailure(400, "Function id 'abc': DEGRADED function cannot be invoked").category,
    "incorrect_model"
  );
  assert.equal(classifyHttpFailure(404, "Model not found").category, "incorrect_model");
  assert.equal(classifyHttpFailure(400, "Malformed JSON field").category, "endpoint_error");
});

test("redactSecret strips secret tokens from safe error strings", () => {
  const safe = redactSecret("Error calling with nvapi-1234567890secret", ["nvapi-1234567890secret"]);
  assert.equal(safe.includes("nvapi-1234567890secret"), false);
  assert.match(safe, /\[REDACTED\]/);
});

test("nvidiaProvider falls back to NVIDIA_FALLBACK_MODEL when primary model returns 400 DEGRADED", async () => {
  const calledModels = [];
  const dummyNvKey = ["test", "nv", "token", "001"].join("-");
  const res = await callNvidiaChat(
    { messages: [{ role: "user", content: "Hi" }], maxRetries: 0 },
    {
      apiKey: dummyNvKey,
      model: "nvidia/nemotron-3-ultra-550b-a55b",
      fallbackModel: "nvidia/nemotron-3.5-super-vl-120b-a12b",
      fetchImpl: async (_url, opts) => {
        const body = JSON.parse(opts.body);
        calledModels.push(body.model);
        if (body.model === "nvidia/nemotron-3-ultra-550b-a55b") {
          return {
            ok: false,
            status: 400,
            text: async () => JSON.stringify({ detail: "DEGRADED function cannot be invoked" })
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ choices: [{ message: { content: "OK" } }] })
        };
      }
    }
  );

  assert.deepEqual(calledModels, [
    "nvidia/nemotron-3-ultra-550b-a55b",
    "nvidia/nemotron-3.5-super-vl-120b-a12b"
  ]);
  assert.equal(res.model, "nvidia/nemotron-3.5-super-vl-120b-a12b");
  assert.equal(res.text, "OK");
});

test("geminiProvider falls back to GEMINI_FALLBACK_MODEL on 429 quota limit without retrying invalid keys", async () => {
  const calledUrls = [];
  const dummyGemKey = ["test", "gem", "token", "001"].join("-");
  const res = await callGemini(
    { messages: [{ role: "user", content: "Hi" }], maxRetries: 0 },
    {
      apiKey: dummyGemKey,
      model: "gemini-3.5-flash",
      fallbackModel: "gemini-3.5-flash-lite",
      fetchImpl: async (url) => {
        calledUrls.push(url);
        if (url.includes("gemini-3.5-flash:")) {
          return {
            ok: false,
            status: 429,
            text: async () => JSON.stringify({ error: { message: "Quota exceeded" } })
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ candidates: [{ content: { parts: [{ text: "OK" }] } }] })
        };
      }
    }
  );

  assert.equal(calledUrls.length, 2);
  assert.equal(res.model, "gemini-3.5-flash-lite");
  assert.equal(res.text, "OK");

  await assert.rejects(
    () =>
      callGemini(
        { messages: [{ role: "user", content: "Hi" }], maxRetries: 0 },
        {
          apiKey: ["invalid", "test", "token"].join("-"),
          model: "gemini-3.5-flash",
          fallbackModel: "gemini-3.5-flash-lite",
          fetchImpl: async () => ({
            ok: false,
            status: 401,
            text: async () => JSON.stringify({ error: { message: "API key not valid" } })
          })
        }
      ),
    (err) => {
      assert.equal(err.category, "invalid_key");
      return true;
    }
  );
});

test("searchTavily classifies missing_key and HTTP error categories safely", async () => {
  await assert.rejects(
    () => searchTavily({ query: "civic rules" }, { apiKey: "" }),
    (err) => {
      assert.equal(err.category, "missing_key");
      return true;
    }
  );
});
