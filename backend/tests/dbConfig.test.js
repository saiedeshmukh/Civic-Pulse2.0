const test = require("node:test");
const assert = require("node:assert/strict");
const {
  sanitizeMongoUri,
  classifyMongoError,
  getConnectionStrategies,
  connectWithFallback
} = require("../src/config/db");

test("sanitizeMongoUri strips username, password, and query parameters", () => {
  const sanitized = sanitizeMongoUri(
    "mongodb+srv://alice:Super%40Secret123@cluster0.example.mongodb.net/civicpulse?retryWrites=true&w=majority"
  );
  assert.equal(sanitized, "mongodb+srv://cluster0.example.mongodb.net/civicpulse");
  assert.equal(sanitized.includes("alice"), false);
  assert.equal(sanitized.includes("Super"), false);
});

test("classifyMongoError diagnoses TLS alert 80 and auth errors clearly", () => {
  const tlsErr = {
    message: "Server selection failed",
    reason: {
      servers: new Map([
        ["shard-00.mongodb.net:27017", { error: { message: "tlsv1 alert internal error (SSL alert number 80)" } }]
      ])
    }
  };
  assert.match(classifyMongoError(tlsErr), /SSL alert 80/i);
  assert.match(classifyMongoError({ message: "bad auth : Authentication failed." }), /Authentication failed/i);
});

test("getConnectionStrategies orders remote vs local vs explicit families", () => {
  assert.deepEqual(
    getConnectionStrategies(0, "mongodb+srv://u:p@cluster0.example.mongodb.net/"),
    [6, 4, 0]
  );
  assert.deepEqual(
    getConnectionStrategies(0, "mongodb://127.0.0.1:27017/civicpulse"),
    [4, 0]
  );
  assert.deepEqual(getConnectionStrategies(4, "mongodb+srv://x"), [4]);
  assert.deepEqual(getConnectionStrategies(6, "mongodb+srv://x"), [6]);
});

test("connectWithFallback retries with IPv4 when IPv6 hits TLS failure", async () => {
  const seenFamilies = [];
  const res = await connectWithFallback({
    uri: "mongodb+srv://example",
    timeoutMs: 10000,
    strategies: [6, 4, 0],
    connectFn: async (_uri, opts) => {
      seenFamilies.push(opts.family || 0);
      if (opts.family === 6) {
        throw new Error("tlsv1 alert internal error");
      }
    }
  });

  assert.deepEqual(seenFamilies, [6, 4]);
  assert.equal(res.familyUsed, 4);
});
