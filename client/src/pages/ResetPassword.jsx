import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { validators } from "../utils/validators.js";
import FormField from "../components/FormField.jsx";

export default function ResetPassword() {
  const { token } = useParams();
  const [v, setV] = useState({ next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (k) => (val) => {
    setV((s) => ({ ...s, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    const found = {};
    const pwMsg = validators.password(v.next);
    if (pwMsg) found.next = pwMsg;
    if (v.confirm !== v.next) found.confirm = "Passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await api(`/auth/reset-password/${token}`, { method: "POST", body: { newPassword: v.next } });
      setDone(true);
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-bg page-center">
      <div className="auth-card narrow">
        {done ? (
          <>
            <h2 className="auth-title">Password updated</h2>
            <p className="auth-sub">You can now log in with your new password.</p>
            <Link className="submit-btn as-link" to="/">Go to login</Link>
          </>
        ) : (
          <>
            <h2 className="auth-title">Choose a new password</h2>
            <p className="auth-sub">Use 8+ characters with at least one letter and one number.</p>
            <form onSubmit={submit} noValidate>
              <FormField id="next" label="New password" type="password" value={v.next} onChange={set("next")} error={errors.next} autoComplete="new-password" />
              <FormField id="confirm" label="Confirm new password" type="password" value={v.confirm} onChange={set("confirm")} error={errors.confirm} autoComplete="new-password" />
              {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
              <button className="submit-btn" type="submit" disabled={loading}>{loading ? "Please wait…" : "Update password"}</button>
            </form>
            <p className="switch-line"><Link className="link-btn" to="/forgot-password">Request a new link</Link></p>
          </>
        )}
      </div>
    </div>
  );
}
