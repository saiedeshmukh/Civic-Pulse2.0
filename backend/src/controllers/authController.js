const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    ward: user.ward,
    location: user.location,
    phone: user.phone,
    department: user.department || null,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, ward, location, phone } = req.body;

  if (!name || !email || !password) {
    throw new AppError("Name, email, and password are required.", 400);
  }
  if (password.length < 6) {
    throw new AppError("Password must be at least 6 characters.", 400);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // Public registration always creates a citizen account
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "citizen",
    ward: ward ? ward.trim() : "",
    location: location ? location.trim() : ward ? ward.trim() : "",
    phone: phone ? phone.trim() : ""
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: "Registration successful.",
    token,
    user: sanitizeUser(user)
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError("Email and password are required.", 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("+password")
    .populate("department", "name code");

  if (!user) {
    throw new AppError("Invalid email or password.", 401);
  }
  if (!user.isActive) {
    throw new AppError("This account has been deactivated. Contact an administrator.", 403);
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    throw new AppError("Invalid email or password.", 401);
  }

  const token = signToken(user);

  res.status(200).json({
    success: true,
    message: "Login successful.",
    token,
    user: sanitizeUser(user)
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user)
  });
});

// PATCH /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, ward, location, phone } = req.body;
  const user = await User.findById(req.user._id).populate("department", "name code");
  if (!user) {
    throw new AppError("User not found.", 404);
  }

  if (name !== undefined) user.name = name.trim();
  if (ward !== undefined) user.ward = ward.trim();
  if (location !== undefined) user.location = location.trim();
  if (phone !== undefined) user.phone = phone.trim();

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    user: sanitizeUser(user)
  });
});

// PATCH /api/auth/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new AppError("Current password and new password are required.", 400);
  }
  if (newPassword.length < 6) {
    throw new AppError("New password must be at least 6 characters.", 400);
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!user) throw new AppError("User not found.", 404);

  const match = await bcrypt.compare(currentPassword, user.password);
  if (!match) {
    throw new AppError("Current password is incorrect.", 401);
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password updated successfully."
  });
});

module.exports = { register, login, getMe, updateProfile, changePassword };
