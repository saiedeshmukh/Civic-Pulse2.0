const test = require("node:test");
const assert = require("node:assert/strict");
const {
  detectLanguage,
  isComplexComplaint,
  classifyIntent,
  selectRoutePlan,
  sanitizeCategory,
  sanitizePriority,
  handleSarthiChat,
  analyzeComplaintImage
} = require("../src/services/ai/aiOrchestrator");
const { callNvidiaChat, AiProviderError } = require("../src/services/ai/providers/nvidiaProvider");
const { callGemini } = require("../src/services/ai/providers/geminiProvider");
const { createAiRateLimiter } = require("../src/middleware/aiRateLimit");

test("detectLanguage recognizes English, Hindi, Hinglish, and Marathi accurately", () => {
  assert.equal(detectLanguage("My area has a major garbage problem"), "en");
  assert.equal(detectLanguage("मेरे क्षेत्र में कचरा नहीं उठाया जा रहा है"), "hi");
  assert.equal(detectLanguage("meri sadak par bada gaddha hai"), "hi");
  assert.equal(detectLanguage("माझ्या भागात पाणी येत नाही, कृपया मदत करा"), "mr");
  assert.equal(detectLanguage("Hello", "mr"), "mr");
});

test("selectRoutePlan matches the Hybrid AI routing matrix", () => {
  assert.deepEqual(
    selectRoutePlan({ intent: "report_issue", language: "en", complex: false }),
    { primary: "nvidia", fallback: "gemini", useTavily: false, reason: "primary_default" }
  );
  assert.deepEqual(
    selectRoutePlan({ intent: "report_issue", language: "en", complex: true }),
    { primary: "gemini", fallback: "nvidia", useTavily: false, reason: "complex" }
  );
  assert.deepEqual(
    selectRoutePlan({ intent: "general", language: "mr", complex: false }),
    { primary: "gemini", fallback: "nvidia", useTavily: false, reason: "marathi" }
  );
  assert.deepEqual(
    selectRoutePlan({ intent: "research", language: "en", complex: false }),
    { primary: "gemini", fallback: "nvidia", useTavily: true, reason: "research" }
  );
  assert.deepEqual(
    selectRoutePlan({ intent: "image_analysis", language: "en", complex: false }),
    { primary: "gemini", fallback: null, useTavily: false, reason: "image" }
  );
});

test("sanitizeCategory and sanitizePriority enforce CivicPulse enums", () => {
  assert.equal(sanitizeCategory("garbage"), "Garbage");
  assert.equal(sanitizeCategory("roads"), "Roads");
  assert.equal(sanitizeCategory("Alien Invasion"), "");
  assert.equal(sanitizePriority("critical"), "Critical");
  assert.equal(sanitizePriority("SuperUltra", "High"), "High");
});

test("handleSarthiChat falls back to Gemini when NVIDIA fails", async () => {
  let geminiCalled = false;

  const mockTools = {
    extractTrackingId: () => null,
    getDepartmentsSummary: async () => [{ id: "d1", name: "Sanitation", code: "SAN", categories: ["Garbage"] }],
    resolveSuggestedDepartment: async () => ({ id: "d1", name: "Sanitation", code: "SAN" })
  };

  const res = await handleSarthiChat(
    {
      conversation: { messages: [], complaintDraft: {} },
      user: { _id: "u1", name: "Aarav", ward: "Ward 12" },
      message: "My area has a major garbage problem near College Road"
    },
    {
      civicTools: mockTools,
      callNvidiaChat: async () => {
        throw new AiProviderError("NVIDIA down", { provider: "nvidia", status: 503 });
      },
      callGemini: async () => {
        geminiCalled = true;
        return {
          provider: "gemini",
          text: JSON.stringify({
            reply: "I've prepared your garbage complaint preview for College Road. Please confirm to submit.",
            intent: "report_issue",
            sentiment: "concerned",
            urgency: "High",
            draftUpdate: {
              isComplaint: true,
              title: "Major garbage accumulation on College Road",
              category: "Garbage",
              priority: "High",
              location: "College Road",
              description: "Major garbage accumulation reported in the College Road area."
            },
            suggestions: ["Confirm & submit"]
          }),
          json: null
        };
      }
    }
  );

  assert.equal(geminiCalled, true);
  assert.equal(res.meta.provider, "gemini");
  assert.equal(res.meta.fallbackUsed, true);
  assert.equal(res.draft.category, "Garbage");
  assert.equal(res.draft.priority, "High");
  assert.equal(res.draft.awaitingConfirmation, true);
  assert.equal(res.reply.toLowerCase().includes("nvidia"), false);
  assert.equal(res.reply.toLowerCase().includes("gemini"), false);
});

test("handleSarthiChat routes research queries through Tavily + Gemini", async () => {
  let tavilyCalled = false;
  let geminiCalled = false;

  const res = await handleSarthiChat(
    {
      conversation: { messages: [] },
      message: "What are the latest municipal waste management rules?"
    },
    {
      civicTools: {
        extractTrackingId: () => null,
        getDepartmentsSummary: async () => []
      },
      searchTavily: async ({ query }) => {
        tavilyCalled = true;
        assert.match(query, /waste management/i);
        return {
          provider: "tavily",
          results: [
            {
              title: "Solid Waste Management Rules",
              url: "https://example.gov.in/swm",
              content: "Source segregation into wet and dry waste is mandatory."
            }
          ]
        };
      },
      callGemini: async ({ systemPrompt }) => {
        geminiCalled = true;
        assert.match(systemPrompt, /Source segregation/);
        return {
          provider: "gemini",
          text: JSON.stringify({
            reply: "Under the Solid Waste Management Rules, households separate wet and dry waste for municipal collection.",
            intent: "research",
            sentiment: "calm",
            urgency: "Low",
            draftUpdate: { isComplaint: false },
            suggestions: ["Report garbage issue"]
          }),
          json: null
        };
      }
    }
  );

  assert.equal(tavilyCalled, true);
  assert.equal(geminiCalled, true);
  assert.equal(res.meta.provider, "gemini");
  assert.match(res.reply, /wet and dry waste/i);
});

test("handleSarthiChat enforces authentication for personal history and complaint submission", async () => {
  const mockTools = {
    extractTrackingId: () => null
  };

  const myIssuesRes = await handleSarthiChat(
    {
      conversation: { messages: [] },
      user: null,
      message: "Show my complaints"
    },
    { civicTools: mockTools }
  );
  assert.equal(myIssuesRes.requiresAuth, true);
  assert.equal(myIssuesRes.intent, "auth_required");

  const submitRes = await handleSarthiChat(
    {
      conversation: {
        messages: [],
        complaintDraft: {
          active: true,
          title: "Broken streetlight",
          category: "Streetlights",
          priority: "Medium",
          location: "Main Street",
          description: "Streetlight near bus stop has been out for three days.",
          awaitingConfirmation: true
        }
      },
      user: null,
      confirmSubmit: true
    },
    { civicTools: mockTools }
  );
  assert.equal(submitRes.requiresAuth, true);
  assert.equal(submitRes.intent, "auth_required");
});

test("handleSarthiChat sanitizes provider names out of replies and uses deterministic fallback for tracking", async () => {
  const res = await handleSarthiChat(
    {
      conversation: { messages: [] },
      message: "Track CP-2026-1001"
    },
    {
      civicTools: {
        extractTrackingId: () => "CP-2026-1001",
        lookupIssueByTrackingId: async () => ({
          trackingId: "CP-2026-1001",
          title: "Water pipe leak",
          category: "Water",
          priority: "High",
          status: "In Progress",
          location: "Station Road",
          department: { name: "Water Supply", code: "WTR" }
        })
      },
      callNvidiaChat: async () => {
        throw new AiProviderError("down", { provider: "nvidia", status: 503 });
      },
      callGemini: async () => {
        throw new AiProviderError("down", { provider: "gemini", status: 503 });
      }
    }
  );

  assert.equal(res.intent, "track_issue");
  assert.equal(res.trackedIssue.trackingId, "CP-2026-1001");
  assert.match(res.reply, /CP-2026-1001/);
  assert.match(res.reply, /Fieldwork in progress/i);
});

test("analyzeComplaintImage validates Gemini output against CivicPulse enums and sanitizes provider errors", async () => {
  const fakeFile = {
    mimetype: "image/jpeg",
    filename: "sample.jpg",
    buffer: Buffer.from("fake-image-bytes")
  };

  const valid = await analyzeComplaintImage(
    { file: fakeFile, language: "en", hint: "Overflowing bin" },
    {
      resolveSuggestedDepartment: async () => ({ id: "d1", name: "Sanitation", code: "SAN" }),
      callGemini: async () => ({
        provider: "gemini",
        text: JSON.stringify({
          isCivicIssue: true,
          issueType: "Overflowing garbage bin",
          title: "Overflowing municipal waste bin",
          category: "garbage",
          priority: "InvalidLevel",
          description: "A roadside garbage bin is overflowing onto the footpath.",
          confidence: "High",
          visibleEvidence: ["Overflowing bin", "Waste on sidewalk"]
        }),
        json: null
      })
    }
  );

  assert.equal(valid.category, "Garbage");
  assert.equal(valid.priority, "Medium");
  assert.equal(valid.suggestedDepartment.name, "Sanitation");
  assert.equal(valid.imageUrl, "/uploads/sample.jpg");

  await assert.rejects(
    () =>
      analyzeComplaintImage(
        { file: fakeFile },
        {
          callGemini: async () => {
            throw new AiProviderError("Gemini secret error", { provider: "gemini", status: 503 });
          }
        }
      ),
    (err) => {
      assert.equal(err.statusCode, 503);
      assert.equal(err.message.toLowerCase().includes("gemini"), false);
      return true;
    }
  );
});

test("isComplexComplaint and classifyIntent distinguish simple vs complex vs tracking help", () => {
  assert.equal(
    classifyIntent({ message: "How to track a complaint?", hasImage: false, trackingId: null }),
    "general"
  );
  assert.equal(
    classifyIntent({ message: "Track CP-2026-4455", hasImage: false, trackingId: "CP-2026-4455" }),
    "track_issue"
  );
  assert.equal(
    isComplexComplaint(
      "There is flooding and sewage leak with exposed streetlight wiring creating electrocution hazard near a school and hospital"
    ),
    true
  );
});

test("nvidiaProvider retries transient 503 once and succeeds without leaking keys", async () => {
  let attempts = 0;
  const res = await callNvidiaChat(
    {
      messages: [{ role: "user", content: "Hello" }],
      maxRetries: 1,
      timeoutMs: 2000
    },
    {
      apiKey: "nvapi-secret-test-key",
      fetchImpl: async (_url, opts) => {
        attempts += 1;
        assert.equal(opts.headers.Authorization, "Bearer nvapi-secret-test-key");
        if (attempts === 1) {
          return { ok: false, status: 503 };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            choices: [{ message: { content: "Namaste! How can I help?" } }]
          })
        };
      }
    }
  );

  assert.equal(attempts, 2);
  assert.equal(res.provider, "nvidia");
  assert.equal(res.text, "Namaste! How can I help?");
});

test("geminiProvider sends x-goog-api-key header (never query param) and parses fenced JSON", async () => {
  const res = await callGemini(
    {
      systemPrompt: "Respond in JSON",
      messages: [{ role: "user", content: "Test Marathi" }],
      jsonMode: true,
      maxRetries: 0
    },
    {
      apiKey: "gem-secret-key",
      fetchImpl: async (url, opts) => {
        assert.equal(url.includes("gem-secret-key"), false);
        assert.equal(opts.headers["x-goog-api-key"], "gem-secret-key");
        return {
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [
              {
                content: {
                  parts: [{ text: "```json\n{\"reply\":\"नमस्कार! मी तुमची काय मदत करू?\"}\n```" }]
                }
              }
            ]
          })
        };
      }
    }
  );

  assert.equal(res.provider, "gemini");
  assert.equal(res.json.reply, "नमस्कार! मी तुमची काय मदत करू?");
});

test("aiRateLimit enforces per-user sliding window and returns 429 with Retry-After", () => {
  const limiter = createAiRateLimiter({ windowMs: 60000, maxRequests: 2 });
  const req = { user: { _id: "rate-test-user" }, ip: "127.0.0.1" };
  const headers = {};
  const res = { setHeader: (k, v) => { headers[k] = v; } };
  const errors = [];

  limiter(req, res, (err) => { if (err) errors.push(err); });
  limiter(req, res, (err) => { if (err) errors.push(err); });
  limiter(req, res, (err) => { if (err) errors.push(err); });

  assert.equal(errors.length, 1);
  assert.equal(errors[0].statusCode, 429);
  assert.ok(Number(headers["Retry-After"]) >= 1);
});
