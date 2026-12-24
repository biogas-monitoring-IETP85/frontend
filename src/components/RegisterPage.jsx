import { useState } from "react";
import { API_CONFIG_ERROR, apiJson } from "../api";

export default function RegisterPage({ onRegistered, onBackToLogin }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await apiJson("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          confirm_password: confirmPassword,
        }),
      });
      onRegistered("Viewer account created successfully. Please sign in.");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="card auth-card card-accent-sky">
        <div className="auth-header">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M19 8v6" />
              <path d="M22 11h-6" />
            </svg>
          </div>
          <div>
            <h1 className="auth-title">Viewer Registration</h1>
            <p className="muted" style={{ margin: "0.15rem 0 0", fontSize: "0.86rem" }}>
              Create a read-only Viewer account for AASTU Group 85
            </p>
          </div>
        </div>

        {API_CONFIG_ERROR && (
          <div className="alert-item" role="alert" style={{ marginBottom: "0.9rem" }}>
            <strong>API Configuration Error:</strong> {API_CONFIG_ERROR}
          </div>
        )}

        <form className="stack-form" onSubmit={handleSubmit}>
          <label>
            Full Name
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Abebe Bikila"
            />
          </label>
          <label>
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@aastu.edu.et"
            />
          </label>
          <label>
            Password (min 8 characters, letters &amp; numbers)
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
            />
          </label>
          <label>
            Confirm Password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
            />
          </label>

          {error && <div className="form-feedback form-feedback-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={submitting || Boolean(API_CONFIG_ERROR)}>
            {submitting ? "Creating account..." : "Create Viewer Account"}
          </button>
        </form>

        <div className="auth-footer">
          <span className="muted">Already have an account?</span>
          <button type="button" className="link-action" onClick={onBackToLogin}>
            ← Back to Sign In
          </button>
        </div>
      </div>
    </div>
  );
}
