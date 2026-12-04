import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth, dashboardPath } from "../context/AuthContext.jsx";
import { validators } from "../utils/validators.js";
import FormField from "../components/FormField.jsx";

export default function ChangePassword() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const forced = user.mustChangePassword;

  const [v, setV] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (k) => (val) => {
    setV((s) => ({ ...s, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    const found = {};
    if (!v.current) found.current = "Enter your current password.";
    const pwMsg = validators.password(v.next);
    if (pwMsg) found.next = pwMsg;
    else if (v.next === v.current) found.next = "New password must be different from the current one.";
    if (v.confirm !== v.next) found.confirm = "Passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const data = await api("/auth/change-password", {
        method: "POST",
        body: { currentPassword: v.current, newPassword: v.next },
      });
      updateUser(data.user);
      navigate(dashboardPath(user.role), { replace: true });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-bg page-center">
      <div className="auth-card narrow">
        <h2 className="auth-title">{forced ? "Set your new password" : "Change password"}</h2>
        <p className="auth-sub">
          {forced
            ? "You are using a password given by the admin. Choose your own to continue."
            : "Enter your current password, then choose a new one."}
        </p>
        <form onSubmit={submit} noValidate>
          <FormField id="current" label={forced ? "Password given by admin" : "Current password"} type="password" value={v.current} onChange={set("current")} error={errors.current} autoComplete="current-password" />
          <FormField id="next" label="New password" type="password" value={v.next} onChange={set("next")} error={errors.next} placeholder="8+ characters, letters and numbers" autoComplete="new-password" />
          <FormField id="confirm" label="Confirm new password" type="password" value={v.confirm} onChange={set("confirm")} error={errors.confirm} autoComplete="new-password" />
          {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
          <button className="submit-btn" type="submit" disabled={loading}>{loading ? "Please wait…" : "Save new password"}</button>
        </form>
        {!forced && (
          <p className="switch-line"><Link className="link-btn" to={dashboardPath(user.role)}>Back to dashboard</Link></p>
        )}
      </div>
    </div>
  );
}
