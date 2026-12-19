export function StatusBadge({ status }) {
  const key = (status || "Pending").toLowerCase().replace(/\s+/g, "-");
  return <span className={`badge badge-status-${key}`}>{status || "Pending"}</span>;
}

export function PriorityBadge({ priority }) {
  const key = (priority || "Medium").toLowerCase();
  return <span className={`badge badge-priority-${key}`}>{priority || "Medium"}</span>;
}

export function RoleBadge({ role }) {
  const label =
    role === "admin"
      ? "Admin"
      : role === "department"
      ? "Department"
      : "Citizen";
  return <span className={`badge badge-role-${role || "citizen"}`}>{label}</span>;
}
