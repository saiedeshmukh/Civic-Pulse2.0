const test = require("node:test");
const assert = require("node:assert/strict");
const { sanitizeMongoUri, classifyMongoError } = require("../src/config/db");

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
