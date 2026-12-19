const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Department = require("../models/Department");
const { USER_ROLES } = require("../constants/issueWorkflow");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

// GET /api/users (Admin only) — search, role filter, pagination
const getUsers = asyncHandler(async (req, res) => {
  const { role, search, department, page = 1, limit = 20 } = req.query;
  const query = {};

  if (role && role !== "All" && USER_ROLES.includes(role)) {
    query.role = role;
  }
  if (department && department !== "All") {
    query.department = department;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    query.$or = [{ name: regex }, { email: regex }, { ward: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(query)
      .select("-password")
      .populate("department", "name code")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    User.countDocuments(query)
  ]);

  res.status(200).json({
    success: true,
    data: users,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1
    }
  });
});

// GET /api/users/:id (Admin only)
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select("-password")
    .populate("department", "name code");
  if (!user) throw new AppError("User not found.", 404);

  res.status(200).json({ success: true, data: user });
});

// POST /api/users (Admin only)
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = "citizen", ward, location, phone, department } = req.body;

  if (!name || !email || !password) {
    throw new AppError("Name, email, and password are required.", 400);
  }
  if (!USER_ROLES.includes(role)) {
    throw new AppError(`Invalid role. Must be one of: ${USER_ROLES.join(", ")}`, 400);
  }

  if (role === "department" && department) {
    const deptExists = await Department.exists({ _id: department });
    if (!deptExists) throw new AppError("Referenced department not found.", 400);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const exists = await User.exists({ email: normalizedEmail });
  if (exists) throw new AppError("A user with this email already exists.", 409);

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role,
    ward: ward || "",
    location: location || ward || "",
    phone: phone || "",
    department: role === "department" ? department || null : null
  });

  const populated = await User.findById(user._id)
    .select("-password")
    .populate("department", "name code");

  res.status(201).json({
    success: true,
    message: "User created successfully.",
    data: populated
  });
});

// PUT /api/users/:id (Admin only)
const updateUser = asyncHandler(async (req, res) => {
  const { name, role, ward, location, phone, department, isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found.", 404);

  if (role !== undefined) {
    if (!USER_ROLES.includes(role)) {
      throw new AppError(`Invalid role. Must be one of: ${USER_ROLES.join(", ")}`, 400);
    }
    user.role = role;
  }
  if (name !== undefined) user.name = name.trim();
  if (ward !== undefined) user.ward = ward.trim();
  if (location !== undefined) user.location = location.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (isActive !== undefined) {
    if (user._id.equals(req.user._id) && isActive === false) {
      throw new AppError("You cannot deactivate your own admin account.", 400);
    }
    user.isActive = Boolean(isActive);
  }
  if (department !== undefined) {
    if (department) {
      const deptExists = await Department.exists({ _id: department });
      if (!deptExists) throw new AppError("Referenced department not found.", 400);
      user.department = department;
    } else {
      user.department = null;
    }
  }
  if (user.role !== "department") {
    user.department = null;
  }

  await user.save();

  const updated = await User.findById(user._id)
    .select("-password")
    .populate("department", "name code");

  res.status(200).json({
    success: true,
    message: "User updated successfully.",
    data: updated
  });
});

// DELETE /api/users/:id (Admin only)
const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === String(req.user._id)) {
    throw new AppError("You cannot delete your own account.", 400);
  }
  const deleted = await User.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError("User not found.", 404);

  res.status(200).json({
    success: true,
    message: "User deleted successfully."
  });
});

module.exports = { getUsers, getUserById, createUser, updateUser, deleteUser };
