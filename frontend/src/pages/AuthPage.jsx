import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Code2, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { extractApiError } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function AuthPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/";

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    password: "",
    password_confirm: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    setServerError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.username.trim()) {
      nextErrors.username = "Username is required.";
    } else if (mode === "register" && form.username.trim().length < 3) {
      nextErrors.username = "Username must be at least 3 characters.";
    }

    if (mode === "register") {
      if (!form.email.trim()) {
        nextErrors.email = "Email address is required.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        nextErrors.email = "Enter a valid email address.";
      }
    }

    if (!form.password) {
      nextErrors.password = "Password is required.";
    } else if (mode === "register" && form.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }

    if (mode === "register" && form.password !== form.password_confirm) {
      nextErrors.password_confirm = "Passwords do not match.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({
          username: form.username.trim(),
          password: form.password,
        });
      } else {
        await register({
          username: form.username.trim(),
          email: form.email.trim(),
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          password: form.password,
          password_confirm: form.password_confirm,
        });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, "Authentication failed. Please check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoUser = (username) => {
    setMode("login");
    setForm((prev) => ({
      ...prev,
      username,
      password: "BuddyPass123!",
    }));
    setErrors({});
    setServerError("");
  };

  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <div className="auth-hero-badge">
          <Code2 size={16} />
          <span>Peer Code &amp; PR Review Hub</span>
        </div>
        <h1>Ship cleaner code with structured peer reviews.</h1>
        <p className="auth-hero-copy">
          Share snippets or pull request diffs, score readability, performance, and
          security using a consistent rubric, and collaborate with line-anchored threaded
          comments.
        </p>
        <div className="auth-feature-list">
          <div className="auth-feature-item">
            <ShieldCheck size={18} />
            <span>Structured 1–5 rubric scoring across Readability, Performance &amp; Security</span>
          </div>
          <div className="auth-feature-item">
            <Code2 size={18} />
            <span>Syntax-highlighted split-pane viewer with click-to-comment lines</span>
          </div>
          <div className="auth-feature-item">
            <User size={18} />
            <span>Track your authored submissions and peer reviews in one profile</span>
          </div>
        </div>
        <div className="demo-box">
          <span className="demo-box-label">Seeded demo accounts (click to fill):</span>
          <div className="demo-chips">
            {["alice", "bob", "maya"].map((name) => (
              <button
                key={name}
                type="button"
                className="demo-chip"
                onClick={() => fillDemoUser(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <small>Password: <code>BuddyPass123!</code></small>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Create Account
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="alert-banner alert-error" role="alert">
              {serverError}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-username">Username</label>
            <div className="input-with-icon">
              <User size={16} />
              <input
                id="auth-username"
                name="username"
                type="text"
                autoComplete="username"
                value={form.username}
                onChange={handleChange}
                placeholder="e.g. alice"
                disabled={submitting}
              />
            </div>
            {errors.username && <p className="field-error">{errors.username}</p>}
          </div>

          {mode === "register" && (
            <>
              <div className="form-group">
                <label htmlFor="auth-email">Email</label>
                <div className="input-with-icon">
                  <Mail size={16} />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    disabled={submitting}
                  />
                </div>
                {errors.email && <p className="field-error">{errors.email}</p>}
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="auth-first-name">First Name (optional)</label>
                  <input
                    id="auth-first-name"
                    name="first_name"
                    type="text"
                    value={form.first_name}
                    onChange={handleChange}
                    placeholder="Alice"
                    disabled={submitting}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="auth-last-name">Last Name (optional)</label>
                  <input
                    id="auth-last-name"
                    name="last_name"
                    type="text"
                    value={form.last_name}
                    onChange={handleChange}
                    placeholder="Chen"
                    disabled={submitting}
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <div className="input-with-icon">
              <Lock size={16} />
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={form.password}
                onChange={handleChange}
                placeholder={mode === "login" ? "Enter your password" : "At least 8 characters"}
                disabled={submitting}
              />
            </div>
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          {mode === "register" && (
            <div className="form-group">
              <label htmlFor="auth-password-confirm">Confirm Password</label>
              <div className="input-with-icon">
                <Lock size={16} />
                <input
                  id="auth-password-confirm"
                  name="password_confirm"
                  type="password"
                  autoComplete="new-password"
                  value={form.password_confirm}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  disabled={submitting}
                />
              </div>
              {errors.password_confirm && (
                <p className="field-error">{errors.password_confirm}</p>
              )}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
      </section>
    </div>
  );
}
