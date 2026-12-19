const mongoose = require("mongoose");
const Issue = require("../models/Issue");
const Department = require("../models/Department");
const {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES
} = require("../constants/issueWorkflow");
const {
  generateTrackingId,
  findDepartmentForCategory,
  validateStatusTransition
} = require("../services/issueService");
const {
  createNotification,
  notifyRole,
  notifyDepartment
} = require("../services/notificationService");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

function populateIssueQuery(query) {
  return query
    .populate("reportedBy", "name email ward role")
    .populate("assignedDepartment", "name code email phone")
    .populate("assignedTo", "name email")
    .populate("statusHistory.changedBy", "name role");
}

// POST /api/issues (Authenticated — Citizen or Admin)
const createIssue = asyncHandler(async (req, res) => {
  const {
    title,
    category,
    description,
    location,
    ward,
    priority = "Medium",
    imageUrl,
    submissionKey,
    departmentId
  } = req.body;

  if (!title || !category || !description || !location) {
    throw new AppError("Title, category, description, and location are required.", 400);
  }
  if (!ISSUE_CATEGORIES.includes(category)) {
    throw new AppError(`Invalid category. Choose from: ${ISSUE_CATEGORIES.join(", ")}`, 400);
  }
  if (!ISSUE_PRIORITIES.includes(priority)) {
    throw new AppError(`Invalid priority. Choose from: ${ISSUE_PRIORITIES.join(", ")}`, 400);
  }

  // Duplicate submission prevention via idempotency key or identical recent report
  if (submissionKey) {
    const existingByKey = await Issue.findOne({ submissionKey: String(submissionKey) });
    if (existingByKey) {
      throw new AppError("Duplicate submission detected. This report was already received.", 409);
    }
  }
  const recentDuplicate = await Issue.findOne({
    reportedBy: req.user._id,
    title: title.trim(),
    location: location.trim(),
    createdAt: { $gte: new Date(Date.now() - 60 * 1000) }
  });
  if (recentDuplicate) {
    throw new AppError(
      `A similar report (${recentDuplicate.trackingId}) was just submitted. Please wait before resubmitting.`,
      409
    );
  }

  const trackingId = await generateTrackingId();
  let matchedDepartment = null;
  if (departmentId) {
    matchedDepartment = await Department.findById(departmentId).select("_id name code");
  }
  if (!matchedDepartment) {
    matchedDepartment = await findDepartmentForCategory(category);
  }
  const resolvedImage = req.file
    ? `/uploads/${req.file.filename}`
    : imageUrl
    ? imageUrl.trim()
    : "";

  const issue = await Issue.create({
    trackingId,
    title: title.trim(),
    category,
    description: description.trim(),
    location: location.trim(),
    ward: ward ? ward.trim() : req.user.ward || "",
    priority,
    imageUrl: resolvedImage,
    status: "Pending",
    reportedBy: req.user._id,
    assignedDepartment: matchedDepartment ? matchedDepartment._id : null,
    submissionKey: submissionKey ? String(submissionKey) : null,
    statusHistory: [
      {
        status: "Pending",
        note: matchedDepartment
          ? `Report filed. Suggested department: ${matchedDepartment.name}.`
          : "Report filed and awaiting review.",
        changedBy: req.user._id,
        changedAt: new Date()
      }
    ]
  });

  // Notify citizen, admins, and matched department staff
  await Promise.all([
    createNotification({
      user: req.user._id,
      issue: issue._id,
      type: "ISSUE_CREATED",
      title: `Report Received: ${issue.trackingId}`,
      message: `Your issue "${issue.title}" has been logged${
        matchedDepartment ? ` and routed to ${matchedDepartment.name}` : ""
      }.`
    }),
    notifyRole("admin", {
      issue: issue._id,
      type: "ISSUE_CREATED",
      title: `New Issue: ${issue.trackingId}`,
      message: `${req.user.name} reported "${issue.title}" (${issue.category}) in ${issue.location}.`
    }),
    matchedDepartment
      ? notifyDepartment(matchedDepartment._id, {
          issue: issue._id,
          type: "ISSUE_CREATED",
          title: `Incoming Issue: ${issue.trackingId}`,
          message: `New ${issue.category} report "${issue.title}" matches your department.`
        })
      : Promise.resolve()
  ]);

  const populated = await populateIssueQuery(Issue.findById(issue._id));

  res.status(201).json({
    success: true,
    message: `Issue reported successfully with tracking ID ${issue.trackingId}.`,
    data: populated
  });
});

// GET /api/issues — search, category, status, priority, ward, department, sort, pagination
const getIssues = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    status,
    priority,
    ward,
    department,
    sort = "-createdAt",
    page = 1,
    limit = 12
  } = req.query;

  const query = {};
  if (category && category !== "All") query.category = category;
  if (status && status !== "All") query.status = status;
  if (priority && priority !== "All") query.priority = priority;
  if (ward && ward !== "All") query.ward = new RegExp(ward.trim(), "i");
  if (department && department !== "All") query.assignedDepartment = department;

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    query.$or = [
      { title: regex },
      { description: regex },
      { location: regex },
      { trackingId: regex },
      { ward: regex }
    ];
  }

  const allowedSorts = {
    "-createdAt": { createdAt: -1 },
    createdAt: { createdAt: 1 },
    "-upvotes": { upvotes: -1, createdAt: -1 },
    priority: { priority: 1, createdAt: -1 }
  };
  const sortObj = allowedSorts[sort] || { createdAt: -1 };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [issues, total] = await Promise.all([
    populateIssueQuery(Issue.find(query)).sort(sortObj).skip(skip).limit(limitNum),
    Issue.countDocuments(query)
  ]);

  res.status(200).json({
    success: true,
    data: issues,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1
    }
  });
});

// GET /api/issues/my — Logged-in citizen's issues
const getMyIssues = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  const query = { reportedBy: req.user._id };

  if (status && status !== "All") query.status = status;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    query.$or = [{ title: regex }, { trackingId: regex }, { location: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [issues, total] = await Promise.all([
    populateIssueQuery(Issue.find(query))
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Issue.countDocuments(query)
  ]);

  res.status(200).json({
    success: true,
    data: issues,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1
    }
  });
});

// GET /api/issues/assigned — Department staff's assigned issues
const getAssignedIssues = asyncHandler(async (req, res) => {
  const deptId = req.user.department?._id || req.user.department;
  if (!deptId && req.user.role === "department") {
    return res.status(200).json({
      success: true,
      data: [],
      pagination: { page: 1, limit: 20, total: 0, pages: 1 }
    });
  }

  const { status, search, page = 1, limit = 20 } = req.query;
  const query = req.user.role === "admin" ? {} : { assignedDepartment: deptId };
  if (status && status !== "All") query.status = status;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    query.$or = [{ title: regex }, { trackingId: regex }, { location: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [issues, total] = await Promise.all([
    populateIssueQuery(Issue.find(query))
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Issue.countDocuments(query)
  ]);

  res.status(200).json({
    success: true,
    data: issues,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1
    }
  });
});

// GET /api/issues/:id — Supports Mongo ObjectId OR trackingId (e.g. CP-2026-1001)
const getIssueById = asyncHandler(async (req, res) => {
  const param = req.params.id.trim();
  const isObjectId = mongoose.Types.ObjectId.isValid(param);
  const filter = isObjectId ? { _id: param } : { trackingId: param.toUpperCase() };

  const issue = await populateIssueQuery(Issue.findOne(filter));
  if (!issue) throw new AppError("Issue not found.", 404);

  res.status(200).json({ success: true, data: issue });
});

// PUT /api/issues/:id — Update issue fields (owner while Pending, or Admin)
const updateIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.id);
  if (!issue) throw new AppError("Issue not found.", 404);

  const isOwner = String(issue.reportedBy) === String(req.user._id);
  const isAdmin = req.user.role === "admin";

  if (!isAdmin && !isOwner) {
    throw new AppError("You do not have permission to edit this issue.", 403);
  }
  if (!isAdmin && issue.status !== "Pending") {
    throw new AppError("Only pending issues can be edited by the reporter.", 400);
  }

  const { title, category, description, location, ward, priority, imageUrl } = req.body;
  if (title !== undefined) issue.title = title.trim();
  if (category !== undefined) {
    if (!ISSUE_CATEGORIES.includes(category)) {
      throw new AppError("Invalid category.", 400);
    }
    issue.category = category;
  }
  if (description !== undefined) issue.description = description.trim();
  if (location !== undefined) issue.location = location.trim();
  if (ward !== undefined) issue.ward = ward.trim();
  if (priority !== undefined && isAdmin) {
    if (!ISSUE_PRIORITIES.includes(priority)) {
      throw new AppError("Invalid priority.", 400);
    }
    issue.priority = priority;
  }
  if (imageUrl !== undefined) issue.imageUrl = imageUrl.trim();

  await issue.save();
  const populated = await populateIssueQuery(Issue.findById(issue._id));

  res.status(200).json({
    success: true,
    message: "Issue updated successfully.",
    data: populated
  });
});

// PUT /api/issues/:id/assign — Admin assigns department (and optionally sets status to Assigned)
const assignDepartment = asyncHandler(async (req, res) => {
  const { departmentId, note } = req.body;
  if (!departmentId) {
    throw new AppError("Department ID is required.", 400);
  }

  const [issue, department] = await Promise.all([
    Issue.findById(req.params.id),
    Department.findById(departmentId)
  ]);

  if (!issue) throw new AppError("Issue not found.", 404);
  if (!department) throw new AppError("Department not found.", 404);

  issue.assignedDepartment = department._id;
  if (issue.status === "Pending" || issue.status === "Under Review") {
    issue.status = "Assigned";
  }

  issue.statusHistory.push({
    status: issue.status,
    note: note?.trim() || `Assigned to ${department.name} by ${req.user.name}.`,
    changedBy: req.user._id,
    changedAt: new Date()
  });

  await issue.save();

  await Promise.all([
    createNotification({
      user: issue.reportedBy,
      issue: issue._id,
      type: "ISSUE_ASSIGNED",
      title: `Issue Assigned: ${issue.trackingId}`,
      message: `Your issue "${issue.title}" has been assigned to ${department.name}.`
    }),
    notifyDepartment(department._id, {
      issue: issue._id,
      type: "ISSUE_ASSIGNED",
      title: `New Assignment: ${issue.trackingId}`,
      message: `Admin assigned "${issue.title}" (${issue.location}) to your department.`
    })
  ]);

  const populated = await populateIssueQuery(Issue.findById(issue._id));

  res.status(200).json({
    success: true,
    message: `Issue assigned to ${department.name}.`,
    data: populated
  });
});

// PUT /api/issues/:id/status — Admin or owning Department updates status with transition check
const updateStatus = asyncHandler(async (req, res) => {
  const { status, note, resolutionNote, departmentId } = req.body;
  if (!status || !ISSUE_STATUSES.includes(status)) {
    throw new AppError(
      `Invalid status. Must be one of: ${ISSUE_STATUSES.join(", ")}`,
      400
    );
  }

  const issue = await Issue.findById(req.params.id);
  if (!issue) throw new AppError("Issue not found.", 404);

  // Department users can only update issues assigned to their department
  if (req.user.role === "department") {
    const userDeptId = String(req.user.department?._id || req.user.department || "");
    if (!userDeptId || String(issue.assignedDepartment || "") !== userDeptId) {
      throw new AppError("You can only update issues assigned to your department.", 403);
    }
  }

  if (!validateStatusTransition(issue.status, status)) {
    throw new AppError(
      `Invalid status transition from "${issue.status}" to "${status}".`,
      400
    );
  }

  if (departmentId && req.user.role === "admin") {
    const deptExists = await Department.exists({ _id: departmentId });
    if (!deptExists) throw new AppError("Referenced department not found.", 404);
    issue.assignedDepartment = departmentId;
  }

  const previousStatus = issue.status;
  issue.status = status;

  if (resolutionNote !== undefined) {
    issue.resolutionNote = resolutionNote.trim();
  }
  if (status === "Resolved") {
    issue.resolvedAt = new Date();
  } else if (previousStatus === "Resolved" && status !== "Resolved") {
    issue.resolvedAt = null;
  }

  issue.statusHistory.push({
    status,
    note: note?.trim() || resolutionNote?.trim() || `Status updated to ${status}.`,
    changedBy: req.user._id,
    changedAt: new Date()
  });

  await issue.save();

  const notifType = status === "Resolved" ? "ISSUE_RESOLVED" : "STATUS_UPDATED";
  await createNotification({
    user: issue.reportedBy,
    issue: issue._id,
    type: notifType,
    title:
      status === "Resolved"
        ? `Issue Resolved: ${issue.trackingId}`
        : `Status Update: ${issue.trackingId}`,
    message:
      status === "Resolved"
        ? `Your issue "${issue.title}" has been marked as Resolved.${
            issue.resolutionNote ? ` Note: ${issue.resolutionNote}` : ""
          }`
        : `Your issue "${issue.title}" moved from ${previousStatus} to ${status}.`
  });

  const populated = await populateIssueQuery(Issue.findById(issue._id));

  res.status(200).json({
    success: true,
    message: `Issue status updated to ${status}.`,
    data: populated
  });
});

// POST /api/issues/:id/support — Toggle authenticated user support/upvote
const toggleSupport = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.id);
  if (!issue) throw new AppError("Issue not found.", 404);

  const userIdStr = String(req.user._id);
  const alreadySupported = issue.supporters.some((id) => String(id) === userIdStr);

  if (alreadySupported) {
    issue.supporters = issue.supporters.filter((id) => String(id) !== userIdStr);
  } else {
    issue.supporters.push(req.user._id);
  }

  issue.upvotes = issue.supporters.length;
  await issue.save();

  const populated = await populateIssueQuery(Issue.findById(issue._id));

  res.status(200).json({
    success: true,
    supported: !alreadySupported,
    data: populated
  });
});

// DELETE /api/issues/:id — Admin or owner while Pending
const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.id);
  if (!issue) throw new AppError("Issue not found.", 404);

  const isOwner = String(issue.reportedBy) === String(req.user._id);
  const isAdmin = req.user.role === "admin";
  if (!isAdmin && (!isOwner || issue.status !== "Pending")) {
    throw new AppError("You do not have permission to delete this issue.", 403);
  }

  await Issue.findByIdAndDelete(issue._id);

  res.status(200).json({
    success: true,
    message: `Issue ${issue.trackingId} deleted successfully.`
  });
});

module.exports = {
  createIssue,
  getIssues,
  getMyIssues,
  getAssignedIssues,
  getIssueById,
  updateIssue,
  assignDepartment,
  updateStatus,
  toggleSupport,
  deleteIssue
};
