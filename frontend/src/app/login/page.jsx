"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPathForRole } from "@/lib/constants";
import Logo from "@/components/Logo";
import { ErrorBanner } from "@/components/States";

export default function LoginPage() {
  const router = useRouter();
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    clearSessionMessage();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      router.push(getDashboardPathForRole(user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword("Password@123");
    setError("");
  };

  return (
    <div className="auth-wrapper">
      <div className="card form-stack">
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 8 }}>
          <Logo href={null} compact size="lg" spinning={submitting} />
          <h1 className="page-title" style={{ fontSize: 28 }}>Sign in</h1>
          <p className="page-subtitle">
            Access your citizen, department, or administrator portal.
          </p>
        </div>

        <ErrorBanner message={error || sessionMessage} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary btn-block" disabled={submitting}>
            {submitting && <Logo href={null} compact size="xs" spinning />}
            <span>{submitting ? "Signing in..." : "Sign in"}</span>
          </button>
        </form>

        <div className="demo-creds">
          <strong style={{ color: "var(--ivory)" }}>Seeded test accounts (Password@123)</strong>
          <button type="button" className="demo-cred-btn" onClick={() => fillDemo("admin@civicpulse.gov")}>
            <span>Admin</span>
            <span>admin@civicpulse.gov</span>
          </button>
          <button type="button" className="demo-cred-btn" onClick={() => fillDemo("aarav@example.com")}>
            <span>Citizen</span>
            <span>aarav@example.com</span>
          </button>
          <button type="button" className="demo-cred-btn" onClick={() => fillDemo("roads.dept@civicpulse.gov")}>
            <span>Department (Roads)</span>
            <span>roads.dept@civicpulse.gov</span>
          </button>
        </div>

        <p style={{ fontSize: 13.5, color: "var(--ivory-soft)", textAlign: "center" }}>
          New to CivicPulse?{" "}
          <Link href="/register" className="link-accent">
            Create a citizen account
          </Link>
        </p>
      </div>
    </div>
  );
}
