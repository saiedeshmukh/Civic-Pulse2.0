const env = require("../config/env");
const { AppError } = require("./errorHandler");

const buckets = new Map();

/**
 * Lightweight sliding-window rate limiter keyed by authenticated user ID or client IP.
 */
function createAiRateLimiter({
  windowMs = env.AI_RATE_LIMIT_WINDOW_MS,
  maxRequests = env.AI_RATE_LIMIT_MAX
} = {}) {
  return function aiRateLimit(req, res, next) {
    const now = Date.now();
    const identity = req.user?._id
      ? `user:${req.user._id}`
      : `ip:${req.ip || req.socket?.remoteAddress || "unknown"}`;

    let timestamps = buckets.get(identity) || [];
    timestamps = timestamps.filter((t) => now - t < windowMs);

    if (timestamps.length >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - timestamps[0])) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return next(
        new AppError(
          `Too many Sarthi requests. Please wait ${retryAfterSec} seconds and try again.`,
          429
        )
      );
    }

    timestamps.push(now);
    buckets.set(identity, timestamps);

    // Periodic bounded cleanup so stale keys never accumulate indefinitely
    if (buckets.size > 1000) {
      for (const [k, list] of buckets.entries()) {
        if (!list.length || now - list[list.length - 1] >= windowMs) {
          buckets.delete(k);
        }
      }
    }

    next();
  };
}

module.exports = { createAiRateLimiter };
