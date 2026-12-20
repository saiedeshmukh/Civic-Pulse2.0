const crypto = require("crypto");
const Issue = require("../../models/Issue");
const Department = require("../../models/Department");
const Poll = require("../../models/Poll");
const { createIssueRecord, findDepartmentForCategory } = require("../issueService");
const { AppError } = require("../../middleware/errorHandler");

const TRACKING_REGEX = /\bCP-\d{4}-\d{4,6}\b/i;

function extractTrackingId(text = "") {
  const match = String(text).match(TRACKING_REGEX);
  return match ? match[0].toUpperCase() : null;
}

/**
 * Looks up a complaint by tracking ID using public-safe projection (never exposes reporter PII).
 */
async function lookupIssueByTrackingId(trackingId) {
  if (!trackingId) return null;
  const issue = await Issue.findOne({ trackingId: trackingId.toUpperCase().trim() })
    .select(
      "trackingId title category priority status location ward description upvotes resolutionNote createdAt updatedAt assignedDepartment statusHistory"
    )
    .populate("assignedDepartment", "name code email phone")
    .lean();

  if (!issue) return null;

  return {
    trackingId: issue.trackingId,
    title: issue.title,
    category: issue.category,
    priority: issue.priority,
    status: issue.status,
    location: issue.location,
    ward: issue.ward || "",
    upvotes: issue.upvotes || 0,
    resolutionNote: issue.resolutionNote || "",
    department: issue.assignedDepartment
      ? {
          name: issue.assignedDepartment.name,
          code: issue.assignedDepartment.code,
          email: issue.assignedDepartment.email || "",
          phone: issue.assignedDepartment.phone || ""
        }
      : null,
    latestUpdate:
      Array.isArray(issue.statusHistory) && issue.statusHistory.length > 0
        ? issue.statusHistory[issue.statusHistory.length - 1]
        : null,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt
  };
}

/**
 * Retrieves only the authenticated user's own recent complaints.
 */
async function getCitizenIssuesSummary(user, limit = 5) {
  if (!user?._id) return null;
  const issues = await Issue.find({ reportedBy: user._id })
    .select("trackingId title category priority status location ward createdAt updatedAt assignedDepartment")
    .populate("assignedDepartment", "name code")
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  const total = await Issue.countDocuments({ reportedBy: user._id });

  return {
    total,
    items: issues.map((i) => ({
      trackingId: i.trackingId,
      title: i.title,
      category: i.category,
      priority: i.priority,
      status: i.status,
      location: i.location,
      department: i.assignedDepartment?.name || "Unassigned",
      createdAt: i.createdAt
    }))
  };
}

/**
 * Returns active municipal departments and categories they handle.
 */
async function getDepartmentsSummary() {
  const depts = await Department.find({ isActive: true })
    .select("name code description categories email phone")
    .sort({ name: 1 })
    .lean();

  return depts.map((d) => ({
    id: String(d._id),
    name: d.name,
    code: d.code,
    categories: d.categories || [],
    email: d.email || "",
    phone: d.phone || ""
  }));
}

/**
 * Returns active community polls summary.
 */
async function getActivePollsSummary() {
  const polls = await Poll.find({ status: "active" })
    .select("question category createdAt options")
    .sort({ createdAt: -1 })
    .limit(4)
    .lean();

  return polls.map((p) => ({
    id: String(p._id),
    question: p.question,
    category: p.category,
    totalVotes: Array.isArray(p.options)
      ? p.options.reduce((acc, o) => acc + (Array.isArray(o.votes) ? o.votes.length : 0), 0)
      : 0
  }));
}

/**
 * Resolves the suggested department for a complaint draft without creating any DB record yet.
 */
async function resolveSuggestedDepartment(category) {
  if (!category) return null;
  const dept = await findDepartmentForCategory(category);
  return dept ? { id: String(dept._id), name: dept.name, code: dept.code } : null;
}

/**
 * Submits a confirmed complaint draft exclusively through the shared issueService pipeline.
 */
async function submitConfirmedComplaint({ user, draft }) {
  if (!user?._id) {
    throw new AppError("Please sign in to submit a complaint.", 401);
  }
  if (!draft?.title || !draft?.category || !draft?.description || !draft?.location) {
    throw new AppError("Title, category, description, and location are required before submission.", 400);
  }

  const submissionKey =
    draft.submissionKey || `sarthi-${user._id}-${crypto.randomUUID()}`;

  const issue = await createIssueRecord({
    user,
    payload: {
      title: draft.title,
      category: draft.category,
      priority: draft.priority || "Medium",
      location: draft.location,
      ward: draft.ward || user.ward || "",
      description: draft.description,
      imageUrl: draft.imageUrl || "",
      departmentId: draft.departmentId || undefined,
      submissionKey
    }
  });

  return {
    _id: issue._id,
    trackingId: issue.trackingId,
    title: issue.title,
    category: issue.category,
    priority: issue.priority,
    status: issue.status,
    location: issue.location,
    ward: issue.ward,
    department: issue.assignedDepartment
      ? { name: issue.assignedDepartment.name, code: issue.assignedDepartment.code }
      : null,
    createdAt: issue.createdAt
  };
}

module.exports = {
  extractTrackingId,
  lookupIssueByTrackingId,
  getCitizenIssuesSummary,
  getDepartmentsSummary,
  getActivePollsSummary,
  resolveSuggestedDepartment,
  submitConfirmedComplaint
};
