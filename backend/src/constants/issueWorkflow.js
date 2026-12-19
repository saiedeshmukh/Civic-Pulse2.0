const ISSUE_CATEGORIES = [
  "Roads",
  "Garbage",
  "Streetlights",
  "Water",
  "Drainage",
  "Public Safety",
  "Parks",
  "Other"
];

const ISSUE_PRIORITIES = ["Low", "Medium", "High", "Critical"];

const ISSUE_STATUSES = [
  "Pending",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Rejected"
];

// Explicit allowed state transitions for pipeline validation
const ALLOWED_STATUS_TRANSITIONS = {
  Pending: ["Under Review", "Assigned", "Rejected"],
  "Under Review": ["Assigned", "In Progress", "Rejected", "Pending"],
  Assigned: ["In Progress", "Resolved", "Rejected", "Under Review"],
  "In Progress": ["Resolved", "Assigned", "Rejected"],
  Resolved: ["In Progress"], // Allow reopening only if needed
  Rejected: ["Under Review"]
};

const USER_ROLES = ["citizen", "admin", "department"];

function isValidTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) return true;
  const allowed = ALLOWED_STATUS_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

module.exports = {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ALLOWED_STATUS_TRANSITIONS,
  USER_ROLES,
  isValidTransition
};
