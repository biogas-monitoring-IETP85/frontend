import { useState } from "react";
import { API_CONFIG_ERROR, apiJson, setAuthToken } from "../api";

export default function LoginPage({ notice, onSuccess, onGoRegister }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await apiJson("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      setAuthToken(data.access_token);
      onSuccess(data.user);
    } catch (err) {
      setError(err.message || "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="card auth-card card-accent-emerald">
        <div className="auth-header">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 2c2.5 3.5 5 6.5 5 10a5 5 0 1 1-10 0c0-3.5 2.5-6.5 5-10Z" />
              <path d="M12 17a2 2 0 0 0 2-2c0-1.2-.9-2.4-2-3.7-1.1 1.3-2 2.5-2 3.7a2 2 0 0 0 2 2Z" />
            </svg>
          </div>
          <div>
            <h1 className="auth-title">Biogas Digester Monitor</h1>
            <p className="muted" style={{ margin: "0.15rem 0 0", fontSize: "0.86rem" }}>
              Sign in with your Admin or Viewer account
            </p>
          </div>
        </div>

        {API_CONFIG_ERROR && (
          <div className="alert-item" role="alert" style={{ marginBottom: "0.9rem" }}>
            <strong>API Configuration Error:</strong> {API_CONFIG_ERROR}
          </div>
        )}

        {notice && !error && (
          <div className="auth-notice" role="status">
            {notice}
          </div>
        )}

        <form className="stack-form" onSubmit={handleSubmit}>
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
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </label>

          {error && <div className="form-feedback form-feedback-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={submitting || Boolean(API_CONFIG_ERROR)}>
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="auth-footer">
          <span className="muted">Need read-only dashboard access?</span>
          <button type="button" className="link-action" onClick={onGoRegister}>
            Register as Viewer →
          </button>
        </div>
      </div>
    </div>
  );
}
