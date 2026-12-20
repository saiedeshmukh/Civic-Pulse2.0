"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Logo from "@/components/Logo";
import { ErrorBanner } from "@/components/States";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    ward: "",
    location: "",
    phone: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card form-stack">
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 8 }}>
          <Logo href={null} compact size="lg" spinning={submitting} />
          <h1 className="page-title" style={{ fontSize: 28 }}>Create account</h1>
          <p className="page-subtitle">
            Register as a citizen to report issues, track progress, and vote in polls.
          </p>
        </div>

        <ErrorBanner message={error} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Neha Deshmukh"
              value={form.name}
              onChange={handleChange}
              minLength={2}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={handleChange}
              minLength={6}
              required
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="ward">Ward</label>
              <input
                id="ward"
                name="ward"
                type="text"
                placeholder="e.g. Ward 12"
                value={form.ward}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="phone">Phone (optional)</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="9800000000"
                value={form.phone}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="location">Neighborhood / Street</label>
            <input
              id="location"
              name="location"
              type="text"
              placeholder="e.g. College Road"
              value={form.location}
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="btn-primary btn-block" disabled={submitting}>
            {submitting && <Logo href={null} compact size="xs" spinning />}
            <span>{submitting ? "Creating account..." : "Create citizen account"}</span>
          </button>
        </form>

        <p style={{ fontSize: 13.5, color: "var(--ivory-soft)", textAlign: "center" }}>
          Already registered?{" "}
          <Link href="/login" className="link-accent">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
