const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const { AppError } = require("./errorHandler");

function extractToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  return header.split(" ")[1] || null;
}

async function protect(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return next(new AppError("Authentication required. Please log in.", 401));
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .select("-password")
      .populate("department", "name code");

    if (!user) {
      return next(new AppError("Account no longer exists.", 401));
    }

    if (!user.isActive) {
      return next(new AppError("This account has been deactivated.", 403));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(new AppError("Session expired. Please log in again.", 401));
    }
    return next(new AppError("Invalid authentication token.", 401));
  }
}

async function optionalProtect(req, res, next) {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .select("-password")
      .populate("department", "name code");
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token for public endpoints
  }
  next();
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Requires role: ${roles.join(" or ")}.`,
          403
        )
      );
    }
    next();
  };
}

module.exports = { protect, optionalProtect, authorize };
