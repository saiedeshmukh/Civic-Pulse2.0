"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { ISSUE_CATEGORIES } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonList } from "@/components/Skeletons";
import ConfirmModal from "@/components/ConfirmModal";

const emptyForm = {
  name: "",
  code: "",
  description: "",
  email: "",
  phone: "",
  categories: []
};

function AdminDepartmentsContent() {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/departments");
      setDepartments(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleCategory = (cat) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/departments/${editingId}`, form);
        toast.success("Department updated.");
      } else {
        await api.post("/departments", form);
        toast.success("Department created.");
      }
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const startEdit = (dept) => {
    setEditingId(dept._id);
    setForm({
      name: dept.name || "",
      code: dept.code || "",
      description: dept.description || "",
      email: dept.email || "",
      phone: dept.phone || "",
      categories: dept.categories || []
    });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/departments/${deleteTarget._id}`);
      toast.success(`Deleted ${deleteTarget.name}.`);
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
          <h1 className="page-title">Department management</h1>
          <p className="page-subtitle">
            Manage municipal departments, contact details, and handled issue categories.
          </p>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      <div className="split-grid">
        <div className="page-stack">
          {loading ? (
            <div className="card"><SkeletonList rows={4} /></div>
          ) : departments.length === 0 ? (
            <EmptyState title="No departments yet" message="Add your first department using the form." />
          ) : (
            <div className="form-stack">
              {departments.map((d) => (
                <div key={d._id} className="card card-sm form-stack" style={{ gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                    <div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <span className="tracking-code">{d.code}</span>
                        <strong style={{ fontSize: 16 }}>{d.name}</strong>
                      </div>
                      <p style={{ fontSize: 13, color: "var(--ivory-muted)", marginTop: 4 }}>
                        {d.description || "No description."}
                      </p>
                    </div>
                    <div className="table-actions">
                      <button type="button" className="btn-outline btn-sm" onClick={() => startEdit(d)}>
                        Edit
                      </button>
                      <button type="button" className="btn-danger btn-sm" onClick={() => setDeleteTarget(d)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {(d.categories || []).map((c) => (
                      <span key={c} className="badge badge-priority-low">{c}</span>
                    ))}
                  </div>

                  <div style={{ display: "flex", gap: 16, fontSize: 12.5, color: "var(--ivory-muted)", flexWrap: "wrap" }}>
                    <span>{d.stats?.totalIssues ?? 0} issues ({d.stats?.resolvedIssues ?? 0} resolved)</span>
                    {d.email && <span>{d.email}</span>}
                    {d.phone && <span>{d.phone}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form className="card form-stack" onSubmit={handleSubmit}>
          <h2 className="card-title">{editingId ? "Edit department" : "Add department"}</h2>

          <div className="field">
            <label htmlFor="d-name">Name</label>
            <input id="d-name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="d-code">Code</label>
              <input id="d-code" placeholder="e.g. RDS" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} required />
            </div>
            <div className="field">
              <label htmlFor="d-phone">Phone</label>
              <input id="d-phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="d-email">Email</label>
            <input id="d-email" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          </div>

          <div className="field">
            <label htmlFor="d-desc">Description</label>
            <textarea id="d-desc" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>

          <div className="field">
            <label>Handled categories</label>
            <div className="chip-list">
              {ISSUE_CATEGORIES.map((c) => (
                <button key={c} type="button" className={`chip ${form.categories.includes(c) ? "active" : ""}`} onClick={() => toggleCategory(c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" className="btn-primary">
              {editingId ? "Update Department" : "Create Department"}
            </button>
            {editingId && (
              <button type="button" className="btn-outline" onClick={() => { setEditingId(null); setForm(emptyForm); }}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete department"
        message={`Delete "${deleteTarget?.name}"? Linked issues and staff references will be safely cleared.`}
        confirmLabel="Delete"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function AdminDepartmentsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDepartmentsContent />
    </ProtectedRoute>
  );
}
