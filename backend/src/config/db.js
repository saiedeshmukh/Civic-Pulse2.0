const mongoose = require("mongoose");
const env = require("./env");

let memoryServerInstance = null;

/**
 * Strips credentials and query tokens from a MongoDB URI so logs never expose secrets.
 */
function sanitizeMongoUri(rawUri = "") {
  if (!rawUri || typeof rawUri !== "string") return "(empty)";
  try {
    const parsed = new URL(rawUri.trim());
    const dbPath = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : "/(default)";
    return `${parsed.protocol}//${parsed.host}${dbPath}`;
  } catch {
    return rawUri.replace(/\/\/([^/@]+)@/, "//***:***@").split("?")[0];
  }
}

function classifyMongoError(err) {
  const serverErrors = [];
  if (err?.reason?.servers instanceof Map) {
    for (const [host, desc] of err.reason.servers.entries()) {
      if (desc?.error?.message) {
        serverErrors.push(`${host}: ${desc.error.message}`);
      }
    }
  }
  const combined = `${err?.message || ""} ${serverErrors.join(" ")}`;

  if (/tlsv1 alert internal error|SSL alert number 80/i.test(combined)) {
    return "TLS handshake rejected by Atlas (SSL alert 80). Common causes: Atlas Network Access IP whitelist mismatch or ISP DNS64/NAT64 IPv6 routing bypassing whitelisted IPv4.";
  }
  if (/authentication failed|bad auth|auth failed/i.test(combined)) {
    return "Authentication failed. Verify database username, password URL-encoding, and Atlas user permissions/authSource.";
  }
  if (/querySrv|ENOTFOUND|EAI_AGAIN/i.test(combined)) {
    return "DNS SRV lookup failed for Atlas host. Check internet/DNS resolver availability for _mongodb._tcp SRV records.";
  }
  if (/ETIMEDOUT|ECONNREFUSED|Server selection timed out/i.test(combined)) {
    return "TCP/27017 or server selection timed out. Check firewall/port 27017 egress and Atlas cluster status.";
  }
  return "";
}

async function connectDB() {
  const safeTarget = sanitizeMongoUri(env.MONGO_URI);
  const hasExplicitEnv = Boolean(process.env.MONGO_URI || process.env.MONGODB_URI);
  const ipFamily = env.MONGO_IP_FAMILY === 4 || env.MONGO_IP_FAMILY === 6 ? env.MONGO_IP_FAMILY : undefined;

  console.info(
    `[DB] Connecting target=${safeTarget} envSource=${
      hasExplicitEnv ? "backend/.env" : "default-local"
    } ipFamily=${ipFamily ? `IPv${ipFamily}` : "auto"} timeoutMs=${env.MONGO_SERVER_SELECTION_TIMEOUT_MS}`
  );

  const connectOpts = {
    serverSelectionTimeoutMS: env.MONGO_SERVER_SELECTION_TIMEOUT_MS,
    connectTimeoutMS: env.MONGO_SERVER_SELECTION_TIMEOUT_MS
  };
  if (ipFamily) {
    connectOpts.family = ipFamily;
  }

  try {
    await mongoose.connect(env.MONGO_URI, connectOpts);
    console.log(
      `MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`
    );
    return { mode: "mongodb", uri: safeTarget };
  } catch (err) {
    const hint = classifyMongoError(err);
    if (!env.ALLOW_MEMORY_DB_FALLBACK) {
      console.error(`[DB] MongoDB connection failed (${safeTarget}): ${err.message}`);
      if (hint) console.error(`[DB] Diagnostic hint: ${hint}`);
      throw err;
    }

    // Optional demo fallback only when explicitly enabled
    console.warn(
      `Local MongoDB unreachable (${err.message}). Starting optional mongodb-memory-server demo fallback...`
    );
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServerInstance = await MongoMemoryServer.create({
      instance: { dbName: "civicpulse" }
    });
    const memoryUri = memoryServerInstance.getUri();
    await mongoose.connect(memoryUri, { dbName: "civicpulse" });
    console.warn(`Connected to DEMO in-memory MongoDB at ${sanitizeMongoUri(memoryUri)}`);
    return { mode: "memory-fallback", uri: sanitizeMongoUri(memoryUri) };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}

module.exports = { connectDB, disconnectDB, sanitizeMongoUri, classifyMongoError };
