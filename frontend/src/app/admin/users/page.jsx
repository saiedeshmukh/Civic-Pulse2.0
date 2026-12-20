"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { USER_ROLES, formatDate } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { RoleBadge } from "@/components/StatusBadge";
import { ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import ConfirmModal from "@/components/ConfirmModal";
import Pagination from "@/components/Pagination";

function AdminUsersContent() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: "", role: "All", page: 1 });
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "department",
    ward: "",
    department: ""
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [uRes, dRes] = await Promise.all([
        api.get("/users", { params: { ...filters, limit: 15 } }),
        api.get("/departments", { auth: false })
      ]);
      setUsers(uRes.data || []);
      setPagination(uRes.pagination || { page: 1, pages: 1, total: 0 });
      setDepartments(dRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post("/users", form);
      toast.success("User account created.");
      setForm({ name: "", email: "", password: "", role: "department", ward: "", department: "" });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdate = async (id, patch) => {
    try {
      await api.put(`/users/${id}`, patch);
      toast.success("User updated.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteTarget._id}`);
      toast.success(`Deleted ${deleteTarget.email}.`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">User management</h1>
          <p className="page-subtitle">
            Manage citizens, department officers, and administrator accounts.
          </p>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      <form className="card form-stack" onSubmit={handleCreate}>
        <h2 className="card-title">Create user account</h2>
        <div className="form-row">
          <div className="field">
            <label>Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required />
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label>Password</label>
            <input type="password" minLength={6} value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required />
          </div>
          <div className="field">
            <label>Role</label>
            <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}>
              {USER_ROLES.map((r) => (<option key={r} value={r}>{r}</option>))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label>Ward</label>
            <input value={form.ward} onChange={(e) => setForm((p) => ({ ...p, ward: e.target.value }))} />
          </div>
          {form.role === "department" && (
            <div className="field">
              <label>Department</label>
              <select value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}>
                <option value="">Select department...</option>
                {departments.map((d) => (<option key={d._id} value={d._id}>{d.name}</option>))}
              </select>
            </div>
          )}
        </div>
        <button type="submit" className="btn-primary" style={{ width: "fit-content" }}>
          Create User
        </button>
      </form>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search name, email, or ward..."
          value={filters.search}
          onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
        />
        <select
          value={filters.role}
          onChange={(e) => setFilters((p) => ({ ...p, role: e.target.value, page: 1 }))}
        >
          <option value="All">All roles</option>
          {USER_ROLES.map((r) => (<option key={r} value={r}>{r}</option>))}
        </select>
      </div>

      {loading ? (
        <div className="card"><SkeletonList rows={5} /></div>
      ) : (
        <>
          <div className="card table-card">
            <div className="table-wrap">
              <table className="data-table responsive-table admin-users-table">
                <thead>
                  <tr>
                    <th className="col-user">User</th>
                    <th className="col-role">Role</th>
                    <th className="col-department">Department</th>
                    <th className="col-status">Status</th>
                    <th className="col-date">Joined</th>
                    <th className="col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="col-user" data-label="User">
                        <strong className="table-primary-text" title={u.name}>{u.name}</strong>
                        <div className="table-subtext" title={u.email}>{u.email}</div>
                      </td>
                      <td className="col-role" data-label="Role">
                        <div className="table-stack-cell">
                          <RoleBadge role={u.role} />
                          <select
                            className="table-select table-select-sm"
                            aria-label={`Change role for ${u.email}`}
                            value={u.role}
                            onChange={(e) => handleUpdate(u._id, { role: e.target.value })}
                          >
                            {USER_ROLES.map((r) => (<option key={r} value={r}>{r}</option>))}
                          </select>
                        </div>
                      </td>
                      <td className="col-department" data-label="Department">
                        {u.role === "department" ? (
                          <select
                            className="table-select"
                            aria-label={`Assign department for ${u.email}`}
                            value={u.department?._id || ""}
                            onChange={(e) => handleUpdate(u._id, { department: e.target.value || null })}
                          >
                            <option value="">None</option>
                            {departments.map((d) => (<option key={d._id} value={d._id}>{d.name}</option>))}
                          </select>
                        ) : (
                          <span className="table-muted">—</span>
                        )}
                      </td>
                      <td className="col-status" data-label="Status">
                        <button type="button" className="btn-outline btn-sm" onClick={() => handleUpdate(u._id, { isActive: !u.isActive })}>
                          {u.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="col-date" data-label="Joined">{formatDate(u.createdAt)}</td>
                      <td className="col-actions" data-label="Actions">
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          onClick={() => setDeleteTarget(u)}
                          aria-label={`Delete ${u.email}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
          />
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete user account"
        message={`Permanently delete ${deleteTarget?.email}?`}
        confirmLabel="Delete"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminUsersContent />
    </ProtectedRoute>
  );
}
