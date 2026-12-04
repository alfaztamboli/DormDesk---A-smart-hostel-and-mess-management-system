import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth, dashboardPath } from "../context/AuthContext.jsx";
import { validators } from "../utils/validators.js";

const ROLES = [
  { key: "hostel_admin", label: "Hostel Admin" },
  { key: "mess_admin", label: "Mess Admin" },
  { key: "student", label: "Student" },
];

// Which fields each form needs, and how each is validated.
const FIELD_CONFIG = {
  name: { label: "Full name", type: "text", placeholder: "As per college records", check: validators.name },
  email: { label: "Official college email", type: "email", placeholder: "name@college.edu.in", check: validators.email },
  phone: { label: "Mobile number", type: "tel", placeholder: "10-digit number", check: validators.phone },
  studentId: { label: "Student ID", type: "text", placeholder: "Given by your hostel admin", check: validators.studentId },
  password: { label: "Password", type: "password", placeholder: "Enter password", check: validators.password },
  loginPassword: { label: "Password", type: "password", placeholder: "Enter password", check: validators.required },
};

function fieldsFor(role, mode) {
  if (role === "student") return ["studentId", "loginPassword"]; // students never sign up
  if (mode === "signup") return ["name", "email", "phone", "password"];
  return ["email", "loginPassword"];
}

export default function AuthCard() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("hostel_admin");
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: "error" | "success", text }

  const isStudent = role === "student";
  const activeMode = isStudent ? "login" : mode;
  const fields = fieldsFor(role, activeMode);

  const reset = () => {
    setValues({});
    setErrors({});
    setFeedback(null);
    setShowPass(false);
  };

  const switchRole = (key) => {
    setRole(key);
    if (key === "student") setMode("login");
    reset();
  };

  const switchMode = (m) => {
    setMode(m);
    reset();
  };

  const onChange = (name, raw) => {
    let value = raw;
    if (name === "phone") value = raw.replace(/\D/g, "").slice(0, 10); // digits only, max 10
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" })); // clear error while typing
  };

  const validateField = (name) => {
    const msg = FIELD_CONFIG[name].check((values[name] || "").trim());
    setErrors((e) => ({ ...e, [name]: msg }));
    return msg;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const found = {};
    fields.forEach((f) => {
      const msg = FIELD_CONFIG[f].check((values[f] || "").trim());
      if (msg) found[f] = msg;
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const endpoint = activeMode === "signup" ? "/auth/signup" : "/auth/login";
      const body =
        activeMode === "signup"
          ? { role, name: values.name.trim(), email: values.email.trim(), phone: values.phone, password: values.password }
          : isStudent
          ? { role, loginId: values.studentId.trim(), password: values.loginPassword }
          : { role, email: values.email.trim(), password: values.loginPassword };

      const data = await api(endpoint, { method: "POST", body });
      login(data); // saves token + user
      // Students with an admin-issued password must pick their own first.
      navigate(data.user.mustChangePassword ? "/change-password" : dashboardPath(data.user.role), { replace: true });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const roleLabel = ROLES.find((r) => r.key === role).label;

  return (
    <div className="auth-card">
      <div className="role-tabs" role="tablist" aria-label="Choose your role">
        {ROLES.map((r) => (
          <button
            key={r.key}
            type="button"
            role="tab"
            aria-selected={role === r.key}
            className={`role-tab ${role === r.key ? "active" : ""}`}
            onClick={() => switchRole(r.key)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <h2 className="auth-title">
        {activeMode === "signup" ? `${roleLabel} Sign Up` : `${roleLabel} Login`}
      </h2>
      <p className="auth-sub">
        {isStudent
          ? "Your ID and password are issued by the hostel admin."
          : activeMode === "signup"
          ? "Register with your official college email."
          : "Welcome back. Please sign in to continue."}
      </p>

      <form onSubmit={onSubmit} noValidate>
        {fields.map((f) => {
          const cfg = FIELD_CONFIG[f];
          const isPass = cfg.type === "password";
          return (
            <div className="field" key={`${role}-${activeMode}-${f}`}>
              <label htmlFor={f}>{cfg.label}</label>
              <div className="input-wrap">
                {f === "phone" && <span className="prefix">+91</span>}
                <input
                  id={f}
                  name={f}
                  type={isPass && showPass ? "text" : cfg.type}
                  inputMode={f === "phone" ? "numeric" : undefined}
                  autoComplete={isPass ? (activeMode === "signup" ? "new-password" : "current-password") : f === "email" ? "email" : "off"}
                  placeholder={cfg.placeholder}
                  value={values[f] || ""}
                  onChange={(e) => onChange(f, e.target.value)}
                  onBlur={() => values[f] && validateField(f)}
                  className={errors[f] ? "invalid" : ""}
                  aria-invalid={!!errors[f]}
                />
                {isPass && (
                  <button
                    type="button"
                    className="toggle-pass"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                )}
              </div>
              {errors[f] && <p className="error-text">{errors[f]}</p>}
              {f === "loginPassword" && (
                <p className="forgot-line">
                  <Link to="/forgot-password">Forgot password?</Link>
                </p>
              )}
            </div>
          );
        })}

        {feedback && <div className={`feedback ${feedback.type}`}>{feedback.text}</div>}

        <button className="submit-btn" type="submit" disabled={loading}>
          {loading ? "Please wait…" : activeMode === "signup" ? "Create account" : "Login"}
        </button>
      </form>

      {!isStudent && (
        <p className="switch-line">
          {activeMode === "login" ? "New admin? " : "Already registered? "}
          <button type="button" className="link-btn" onClick={() => switchMode(activeMode === "login" ? "signup" : "login")}>
            {activeMode === "login" ? "Sign up" : "Login"}
          </button>
        </p>
      )}
      {isStudent && (
        <p className="switch-line muted">No sign-up for students. Contact your hostel admin.</p>
      )}
    </div>
  );
}
