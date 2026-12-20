const crypto = require("crypto");
const Department = require("../models/Department");
const Issue = require("../models/Issue");
const {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  isValidTransition
} = require("../constants/issueWorkflow");
const {
  createNotification,
  notifyRole,
  notifyDepartment
} = require("./notificationService");
const { AppError } = require("../middleware/errorHandler");

function populateIssueQuery(query) {
  return query
    .populate("reportedBy", "name email ward role")
    .populate("assignedDepartment", "name code email phone")
    .populate("assignedTo", "name email")
    .populate("statusHistory.changedBy", "name role");
}

function populateIssueListQuery(query) {
  return query
    .select("-statusHistory")
    .populate("reportedBy", "name email ward role")
    .populate("assignedDepartment", "name code email phone")
    .populate("assignedTo", "name email")
    .lean();
}

async function generateTrackingId() {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 10; attempt++) {
    const suffix = crypto.randomInt(1000, 9999);
    const trackingId = `CP-${year}-${suffix}`;
    const exists = await Issue.exists({ trackingId });
    if (!exists) return trackingId;
  }
  return `CP-${year}-${Date.now().toString().slice(-6)}`;
}

async function findDepartmentForCategory(category) {
  if (!category) return null;
  const dept = await Department.findOne({
    isActive: true,
    categories: category
  }).select("_id name code");
  return dept || null;
}

function validateStatusTransition(fromStatus, toStatus) {
  return isValidTransition(fromStatus, toStatus);
}

/**
 * Shared complaint creation pipeline used by both REST /api/issues and Sarthi AI.
 * Enforces enum validation, idempotency, 60s duplicate detection, department routing,
 * status history initialization, and multi-party notifications.
 */
async function createIssueRecord({ user, payload = {}, file = null }) {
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
  } = payload;

  if (!title || !category || !description || !location) {
    throw new AppError("Title, category, description, and location are required.", 400);
  }
  if (!ISSUE_CATEGORIES.includes(category)) {
    throw new AppError(`Invalid category. Choose from: ${ISSUE_CATEGORIES.join(", ")}`, 400);
  }
  if (!ISSUE_PRIORITIES.includes(priority)) {
    throw new AppError(`Invalid priority. Choose from: ${ISSUE_PRIORITIES.join(", ")}`, 400);
  }

  if (submissionKey) {
    const existingByKey = await Issue.findOne({ submissionKey: String(submissionKey) });
    if (existingByKey) {
      throw new AppError("Duplicate submission detected. This report was already received.", 409);
    }
  }

  const recentDuplicate = await Issue.findOne({
    reportedBy: user._id,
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

  const resolvedImage = file
    ? `/uploads/${file.filename}`
    : imageUrl
    ? String(imageUrl).trim()
    : "";

  const issue = await Issue.create({
    trackingId,
    title: title.trim(),
    category,
    description: description.trim(),
    location: location.trim(),
    ward: ward ? String(ward).trim() : user.ward || "",
    priority,
    imageUrl: resolvedImage,
    status: "Pending",
    reportedBy: user._id,
    assignedDepartment: matchedDepartment ? matchedDepartment._id : null,
    submissionKey: submissionKey ? String(submissionKey) : null,
    statusHistory: [
      {
        status: "Pending",
        note: matchedDepartment
          ? `Report filed. Suggested department: ${matchedDepartment.name}.`
          : "Report filed and awaiting review.",
        changedBy: user._id,
        changedAt: new Date()
      }
    ]
  });

  await Promise.all([
    createNotification({
      user: user._id,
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
      message: `${user.name} reported "${issue.title}" (${issue.category}) in ${issue.location}.`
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

  return populateIssueQuery(Issue.findById(issue._id));
}

module.exports = {
  populateIssueQuery,
  populateIssueListQuery,
  generateTrackingId,
  findDepartmentForCategory,
  validateStatusTransition,
  createIssueRecord
};
