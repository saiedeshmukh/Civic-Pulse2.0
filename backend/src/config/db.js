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

function isAuthError(err) {
  return /authentication failed|bad auth|auth failed/i.test(err?.message || "");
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
  if (isAuthError(err)) {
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

/**
 * Builds the sequence of IP family strategies to try for Mongoose.
 * Eliminates Node's non-deterministic Happy Eyeballs race on dual-stack/NAT64 networks
 * by trying pure IPv6 (6) then pure IPv4 (4) for remote URIs (and IPv4 first for local URIs).
 */
function getConnectionStrategies(configuredFamily = env.MONGO_IP_FAMILY, uri = env.MONGO_URI) {
  if (configuredFamily === 4 || configuredFamily === 6) {
    return [configuredFamily];
  }
  const isLocal = /:\/\/([^/@]+@)?(localhost|127\.0\.0\.1|\[::1\])([:/?]|$)/i.test(uri || "");
  return isLocal ? [4, 0] : [6, 4, 0];
}

async function connectWithFallback({ uri, timeoutMs, strategies, connectFn = (u, o) => mongoose.connect(u, o) }) {
  let lastErr = null;
  for (let i = 0; i < strategies.length; i++) {
    const fam = strategies[i];
    const hasNext = i < strategies.length - 1;
    const attemptTimeout = hasNext ? Math.min(timeoutMs, 6000) : timeoutMs;
    const opts = {
      serverSelectionTimeoutMS: attemptTimeout,
      connectTimeoutMS: attemptTimeout
    };
    if (fam === 4 || fam === 6) {
      opts.family = fam;
    }

    try {
      await connectFn(uri, opts);
      return { familyUsed: fam };
    } catch (err) {
      lastErr = err;
      if (!hasNext || isAuthError(err)) {
        throw err;
      }
      const nextFam = strategies[i + 1];
      console.warn(
        `[DB] Connection attempt (${fam ? `IPv${fam}` : "auto"}) failed; retrying with ${
          nextFam ? `IPv${nextFam}` : "auto"
        }...`
      );
    }
  }
  throw lastErr;
}

async function connectDB() {
  const safeTarget = sanitizeMongoUri(env.MONGO_URI);
  const hasExplicitEnv = Boolean(process.env.MONGO_URI || process.env.MONGODB_URI);
  const strategies = getConnectionStrategies(env.MONGO_IP_FAMILY, env.MONGO_URI);

  console.info(
    `[DB] Connecting target=${safeTarget} envSource=${
      hasExplicitEnv ? "backend/.env" : "default-local"
    } ipFamily=${
      env.MONGO_IP_FAMILY === 4 || env.MONGO_IP_FAMILY === 6
        ? `IPv${env.MONGO_IP_FAMILY}`
        : strategies.map((f) => (f ? `IPv${f}` : "auto")).join("->")
    } timeoutMs=${env.MONGO_SERVER_SELECTION_TIMEOUT_MS}`
  );

  try {
    await connectWithFallback({
      uri: env.MONGO_URI,
      timeoutMs: env.MONGO_SERVER_SELECTION_TIMEOUT_MS,
      strategies
    });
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

module.exports = {
  connectDB,
  disconnectDB,
  sanitizeMongoUri,
  classifyMongoError,
  getConnectionStrategies,
  connectWithFallback
};
