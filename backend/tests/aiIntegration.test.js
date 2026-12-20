const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../src/app");
const env = require("../src/config/env");
const User = require("../src/models/User");
const Department = require("../src/models/Department");
const Issue = require("../src/models/Issue");
const AiConversation = require("../src/models/AiConversation");

let mongoServer;
let server;
let baseUrl;
let citizenUser;
let otherUser;
let citizenToken;
let otherToken;

async function jsonReq(path, { method = "GET", token = null, body = undefined } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const payload = await res.json();
  return { status: res.status, headers: res.headers, payload };
}

test.before(async () => {
  mongoServer = await MongoMemoryServer.create({ instance: { dbName: "civicpulse_test" } });
  await mongoose.connect(mongoServer.getUri(), { dbName: "civicpulse_test" });

  await Department.create({
    name: "Sanitation & Waste Management",
    code: "SAN",
    categories: ["Garbage"],
    isActive: true
  });

  const pwHash = await bcrypt.hash("Password@123", 10);
  citizenUser = await User.create({
    name: "Aarav Citizen",
    email: "aarav.test@example.com",
    password: pwHash,
    role: "citizen",
    ward: "Ward 12"
  });
  otherUser = await User.create({
    name: "Meera Citizen",
    email: "meera.test@example.com",
    password: pwHash,
    role: "citizen",
    ward: "Ward 4"
  });

  citizenToken = jwt.sign({ id: citizenUser._id, role: citizenUser.role }, env.JWT_SECRET, {
    expiresIn: "1h"
  });
  otherToken = jwt.sign({ id: otherUser._id, role: otherUser.role }, env.JWT_SECRET, {
    expiresIn: "1h"
  });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

test("GET /api/ai/health returns capability flags without secrets", async () => {
  const { status, payload } = await jsonReq("/ai/health");
  assert.equal(status, 200);
  assert.equal(payload.success, true);
  assert.equal(typeof payload.data.capabilities.tracking, "boolean");
  assert.equal(JSON.stringify(payload).includes("API_KEY"), false);
});

test("Sarthi chat enforces confirmation before creating Issue, prevents duplicates, and tracks real DB records", async () => {
  const sessionKey = "sarthi_test_session_1";

  // 1. Pre-seed an active confirmed draft in AiConversation as if Sarthi collected slots
  await AiConversation.create({
    sessionKey,
    user: citizenUser._id,
    complaintDraft: {
      active: true,
      title: "Overflowing garbage dump near market gate",
      category: "Garbage",
      priority: "High",
      location: "College Road Market Gate",
      ward: "Ward 12",
      description: "Garbage bins have been overflowing onto College Road for two days.",
      submissionKey: "sarthi-test-idemp-001",
      awaitingConfirmation: true
    }
  });

  // 2. Unauthenticated user cannot hijack citizen's session
  const hijackRes = await jsonReq("/ai/chat", {
    method: "POST",
    body: { sessionKey, confirmSubmit: true }
  });
  assert.equal(hijackRes.status, 403);

  // 3. Another authenticated user cannot access citizen's session
  const otherGet = await jsonReq(`/ai/sessions/${sessionKey}`, { token: otherToken });
  assert.equal(otherGet.status, 403);

  // 4. Authenticated owner confirms submission -> creates real Issue via issueService
  const confirmRes = await jsonReq("/ai/chat", {
    method: "POST",
    token: citizenToken,
    body: { sessionKey, confirmSubmit: true }
  });
  assert.equal(confirmRes.status, 200);
  assert.equal(confirmRes.payload.data.intent, "complaint_submitted");
  const createdTrackingId = confirmRes.payload.data.issue.trackingId;
  assert.match(createdTrackingId, /^CP-\d{4}-\d{4,6}$/);

  // 5. Verify Issue exists in MongoDB and auto-routed to Sanitation department
  const dbIssue = await Issue.findOne({ trackingId: createdTrackingId }).populate("assignedDepartment");
  assert.ok(dbIssue);
  assert.equal(dbIssue.assignedDepartment.code, "SAN");
  assert.equal(String(dbIssue.reportedBy), String(citizenUser._id));

  // 6. Verify tracking via Sarthi returns real database record
  const trackRes = await jsonReq("/ai/chat", {
    method: "POST",
    body: { message: `Track ${createdTrackingId}` }
  });
  assert.equal(trackRes.status, 200);
  assert.equal(trackRes.payload.data.trackedIssue.trackingId, createdTrackingId);
  assert.equal(trackRes.payload.data.trackedIssue.status, "Pending");

  // 7. Duplicate submission with same submissionKey is rejected with 409
  await AiConversation.findOneAndUpdate(
    { sessionKey },
    {
      $set: {
        complaintDraft: {
          active: true,
          title: "Overflowing garbage dump near market gate",
          category: "Garbage",
          priority: "High",
          location: "College Road Market Gate",
          description: "Garbage bins have been overflowing onto College Road for two days.",
          submissionKey: "sarthi-test-idemp-001",
          awaitingConfirmation: true
        }
      }
    }
  );
  const dupRes = await jsonReq("/ai/chat", {
    method: "POST",
    token: citizenToken,
    body: { sessionKey, confirmSubmit: true }
  });
  assert.equal(dupRes.status, 409);

  // 8. Authenticated citizen can view own complaints via Sarthi, unauthenticated gets auth prompt
  const unauthMy = await jsonReq("/ai/chat", {
    method: "POST",
    body: { message: "Show my complaints" }
  });
  assert.equal(unauthMy.status, 200);
  assert.equal(unauthMy.payload.data.requiresAuth, true);

  const authMy = await jsonReq("/ai/chat", {
    method: "POST",
    token: citizenToken,
    body: { message: "Show my complaints" }
  });
  assert.equal(authMy.status, 200);
  assert.equal(authMy.payload.data.myIssues.length, 1);
  assert.equal(authMy.payload.data.myIssues[0].trackingId, createdTrackingId);
});

test("POST /api/ai/analyze-image requires auth and validates missing file", async () => {
  const unauth = await jsonReq("/ai/analyze-image", { method: "POST", body: {} });
  assert.equal(unauth.status, 401);

  const missingFile = await jsonReq("/ai/analyze-image", {
    method: "POST",
    token: citizenToken,
    body: {}
  });
  assert.equal(missingFile.status, 400);
});

test("Existing POST /api/issues and GET /api/issues/:id remain backward-compatible", async () => {
  const createRes = await jsonReq("/issues", {
    method: "POST",
    token: citizenToken,
    body: {
      title: "Broken garbage bin on MG Road",
      category: "Garbage",
      priority: "Medium",
      location: "MG Road Square",
      description: "Community garbage bin has a broken lid and waste is spilling outside.",
      submissionKey: "compat-issue-001"
    }
  });
  assert.equal(createRes.status, 201);
  assert.equal(createRes.payload.success, true);
  const trackingId = createRes.payload.data.trackingId;
  assert.match(trackingId, /^CP-\d{4}-\d{4,6}$/);

  const getRes = await jsonReq(`/issues/${trackingId}`);
  assert.equal(getRes.status, 200);
  assert.equal(getRes.payload.data.trackingId, trackingId);
  assert.equal(getRes.payload.data.assignedDepartment.code, "SAN");
});
