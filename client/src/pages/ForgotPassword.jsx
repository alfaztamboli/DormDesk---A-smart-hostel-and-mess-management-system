import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { validators } from "../utils/validators.js";
import FormField from "../components/FormField.jsx";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    const m = validators.email(email.trim());
    setError(m);
    if (m) return;

    setLoading(true);
    try {
      const data = await api("/auth/forgot-password", { method: "POST", body: { email: email.trim() } });
      setMsg({ type: "success", text: data.message });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-bg page-center">
      <div className="auth-card narrow">
        <h2 className="auth-title">Forgot password?</h2>
        <p className="auth-sub">
          Enter the email registered with your account (students: the email your hostel admin entered for you).
          We will send you a link to set a new password. It works for 30 minutes.
        </p>
        <form onSubmit={submit} noValidate>
          <FormField id="email" label="Registered email" type="email" value={email} onChange={(v) => { setEmail(v); setError(""); }} error={error} placeholder="name@example.com" autoComplete="email" />
          {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
          <button className="submit-btn" type="submit" disabled={loading}>{loading ? "Please wait…" : "Send reset link"}</button>
        </form>
        <p className="switch-line"><Link className="link-btn" to="/">Back to login</Link></p>
      </div>
    </div>
  );
}
