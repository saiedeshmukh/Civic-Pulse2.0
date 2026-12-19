const Department = require("../models/Department");
const Issue = require("../models/Issue");
const User = require("../models/User");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

// GET /api/departments (Public/Auth) — includes live issue counts
const getDepartments = asyncHandler(async (req, res) => {
  const { search, activeOnly } = req.query;
  const query = {};
  if (activeOnly === "true") query.isActive = true;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    query.$or = [{ name: regex }, { code: regex }, { description: regex }];
  }

  const [departments, issueCounts] = await Promise.all([
    Department.find(query)
      .populate("headUser", "name email")
      .sort({ name: 1 })
      .lean(),
    Issue.aggregate([
      { $match: { assignedDepartment: { $ne: null } } },
      {
        $group: {
          _id: "$assignedDepartment",
          totalIssues: { $sum: 1 },
          resolvedIssues: {
            $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] }
          },
          openIssues: {
            $sum: {
              $cond: [
                { $in: ["$status", ["Assigned", "In Progress", "Under Review", "Pending"]] },
                1,
                0
              ]
            }
          }
        }
      }
    ])
  ]);

  const countsMap = new Map(issueCounts.map((c) => [String(c._id), c]));
  const enriched = departments.map((d) => {
    const c = countsMap.get(String(d._id));
    return {
      ...d,
      stats: {
        totalIssues: c?.totalIssues || 0,
        resolvedIssues: c?.resolvedIssues || 0,
        openIssues: c?.openIssues || 0
      }
    };
  });

  res.status(200).json({ success: true, data: enriched });
});

// GET /api/departments/:id
const getDepartmentById = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id).populate(
    "headUser",
    "name email"
  );
  if (!department) throw new AppError("Department not found.", 404);

  const [staffCount, issueCount] = await Promise.all([
    User.countDocuments({ department: department._id }),
    Issue.countDocuments({ assignedDepartment: department._id })
  ]);

  res.status(200).json({
    success: true,
    data: { ...department.toObject(), staffCount, issueCount }
  });
});

// POST /api/departments (Admin only)
const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, description, email, phone, categories, headUser, isActive } = req.body;
  if (!name || !code) {
    throw new AppError("Department name and code are required.", 400);
  }

  const department = await Department.create({
    name: name.trim(),
    code: code.trim().toUpperCase(),
    description: description ? description.trim() : "",
    email: email ? email.trim().toLowerCase() : "",
    phone: phone ? phone.trim() : "",
    categories: Array.isArray(categories) ? categories : [],
    headUser: headUser || null,
    isActive: isActive !== undefined ? Boolean(isActive) : true
  });

  res.status(201).json({
    success: true,
    message: "Department created successfully.",
    data: department
  });
});

// PUT /api/departments/:id (Admin only)
const updateDepartment = asyncHandler(async (req, res) => {
  const { name, code, description, email, phone, categories, headUser, isActive } = req.body;
  const department = await Department.findById(req.params.id);
  if (!department) throw new AppError("Department not found.", 404);

  if (name !== undefined) department.name = name.trim();
  if (code !== undefined) department.code = code.trim().toUpperCase();
  if (description !== undefined) department.description = description.trim();
  if (email !== undefined) department.email = email.trim().toLowerCase();
  if (phone !== undefined) department.phone = phone.trim();
  if (Array.isArray(categories)) department.categories = categories;
  if (headUser !== undefined) department.headUser = headUser || null;
  if (isActive !== undefined) department.isActive = Boolean(isActive);

  await department.save();

  res.status(200).json({
    success: true,
    message: "Department updated successfully.",
    data: department
  });
});

// DELETE /api/departments/:id (Admin only)
const deleteDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) throw new AppError("Department not found.", 404);

  // Safely clear references on linked issues and users
  await Promise.all([
    Issue.updateMany(
      { assignedDepartment: department._id },
      { $set: { assignedDepartment: null } }
    ),
    User.updateMany(
      { department: department._id },
      { $set: { department: null } }
    ),
    Department.findByIdAndDelete(department._id)
  ]);

  res.status(200).json({
    success: true,
    message: "Department deleted and linked references cleared."
  });
});

module.exports = {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment
};
