"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import { RoleBadge } from "@/components/StatusBadge";
import { ErrorBanner, SuccessBanner } from "@/components/States";

function ProfileContent() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    ward: user?.ward || "",
    location: user?.location || "",
    phone: user?.phone || ""
  });
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: ""
  });
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    setSaving(true);
    try {
      await updateProfile(form);
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileErr(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg("");
    setPwErr("");
    try {
      await api.patch("/auth/password", pwForm);
      setPwMsg("Password updated successfully.");
      setPwForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setPwErr(err.message);
    }
  };

  return (
    <div className="page-stack" style={{ maxWidth: 820, margin: "0 auto" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">User profile</h1>
          <p className="page-subtitle">
            Manage your account information and password.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <RoleBadge role={user?.role} />
          {user?.department?.name && (
            <span className="badge badge-priority-low">{user.department.name}</span>
          )}
        </div>
      </div>

      <form className="card form-stack" onSubmit={handleSaveProfile}>
        <h2 className="card-title">Personal details</h2>
        <ErrorBanner message={profileErr} />
        <SuccessBanner message={profileMsg} />

        <div className="form-row">
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input value={user?.email || ""} disabled />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="ward">Ward</label>
            <input
              id="ward"
              value={form.ward}
              onChange={(e) => setForm((p) => ({ ...p, ward: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="location">Neighborhood / Location</label>
          <input
            id="location"
            value={form.location}
            onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
          />
        </div>

        <button type="submit" className="btn-primary" style={{ width: "fit-content" }} disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </button>
      </form>

      <form className="card form-stack" onSubmit={handleChangePassword}>
        <h2 className="card-title">Change password</h2>
        <ErrorBanner message={pwErr} />
        <SuccessBanner message={pwMsg} />

        <div className="form-row">
          <div className="field">
            <label htmlFor="currentPassword">Current password</label>
            <input
              id="currentPassword"
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="newPassword">New password</label>
            <input
              id="newPassword"
              type="password"
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              required
            />
          </div>
        </div>

        <button type="submit" className="btn-outline" style={{ width: "fit-content" }}>
          Update password
        </button>
      </form>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}
