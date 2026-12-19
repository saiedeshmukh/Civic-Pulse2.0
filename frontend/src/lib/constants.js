export const ISSUE_CATEGORIES = [
  "Roads",
  "Garbage",
  "Streetlights",
  "Water",
  "Drainage",
  "Public Safety",
  "Parks",
  "Other"
];

export const ISSUE_PRIORITIES = ["Low", "Medium", "High", "Critical"];

export const ISSUE_STATUSES = [
  "Pending",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Rejected"
];

export const ALLOWED_STATUS_TRANSITIONS = {
  Pending: ["Under Review", "Assigned", "Rejected"],
  "Under Review": ["Assigned", "In Progress", "Rejected", "Pending"],
  Assigned: ["In Progress", "Resolved", "Rejected", "Under Review"],
  "In Progress": ["Resolved", "Assigned", "Rejected"],
  Resolved: ["In Progress"],
  Rejected: ["Under Review"]
};

export const USER_ROLES = ["citizen", "admin", "department"];

export function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return "";
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://") || imageUrl.startsWith("data:")) {
    return imageUrl;
  }
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const serverBase = apiBase.replace(/\/api\/?$/, "");
  return `${serverBase}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

export function getDashboardPathForRole(role) {
  if (role === "admin") return "/admin";
  if (role === "department") return "/department";
  return "/dashboard";
}
