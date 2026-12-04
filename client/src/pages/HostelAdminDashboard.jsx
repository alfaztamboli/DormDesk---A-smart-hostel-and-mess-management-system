import { useEffect, useState } from "react";
import { api } from "../api.js";
import { validators } from "../utils/validators.js";
import DashboardLayout, { FeatureGrid } from "../components/DashboardLayout.jsx";
import FormField from "../components/FormField.jsx";

const EMPTY = { loginId: "", name: "", email: "", phone: "", roomNo: "" };

export default function HostelAdminDashboard() {
  const [students, setStudents] = useState([]);
  const [listError, setListError] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const [creds, setCreds] = useState(null); // { loginId, name, tempPassword } shown once
  const [copied, setCopied] = useState(false);

  const load = () =>
    api("/students")
      .then((d) => setStudents(d.students))
      .catch((e) => setListError(e.message));

  useEffect(() => {
    load();
  }, []);

  const set = (k) => (val) => {
    setForm((f) => ({ ...f, [k]: k === "phone" ? val.replace(/\D/g, "").slice(0, 10) : val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    const found = {};
    const checks = { loginId: validators.studentId, name: validators.name, email: validators.email, phone: validators.phone };
    Object.entries(checks).forEach(([k, fn]) => {
      const m = fn(form[k].trim());
      if (m) found[k] = m;
    });
    if (form.roomNo && !/^[A-Za-z0-9 -]{1,10}$/.test(form.roomNo.trim())) found.roomNo = "Letters, numbers, space or - only (max 10).";
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const data = await api("/students", {
        method: "POST",
        body: {
          loginId: form.loginId.trim(),
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone,
          roomNo: form.roomNo.trim(),
        },
      });
      setCreds({ loginId: data.student.loginId, name: data.student.name, tempPassword: data.tempPassword });
      setCopied(false);
      setForm(EMPTY);
      load();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const reissue = async (s) => {
    if (!window.confirm(`Reset ${s.name} to the default password? Their current password will stop working.`)) return;
    try {
      const data = await api(`/students/${s._id}/reset-password`, { method: "POST" });
      setCreds({ loginId: s.loginId, name: s.name, tempPassword: data.tempPassword });
      setCopied(false);
      load();
    } catch (err) {
      setListError(err.message);
    }
  };

  const copy = async () => {
    const text = `DormDesk login\nStudent ID: ${creds.loginId}\nDefault password: ${creds.tempPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      /* clipboard blocked: the admin can still copy by hand */
    }
  };

  return (
    <DashboardLayout title="Hostel Admin Dashboard">
      {creds && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal">
            <h3>Student login ready</h3>
            <p>Give these details to <strong>{creds.name}</strong>. They will be asked to choose their own password at first login.</p>
            <div className="cred-box">
              <div><span>Student ID</span><strong>{creds.loginId}</strong></div>
              <div><span>Default password</span><strong className="mono">{creds.tempPassword}</strong></div>
            </div>
            <p className="hint">Until the student logs in and changes it, anyone who knows this ID and password can use the account.</p>
            <div className="modal-actions">
              <button className="ghost-btn" onClick={copy}>{copied ? "Copied" : "Copy details"}</button>
              <button className="submit-btn small" onClick={() => setCreds(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      <section className="panel">
        <h2>Add a student</h2>
        <p className="hint">You choose the Student ID (for example the college roll number). Every new student starts with the same default password and must change it at first login.</p>
        <form onSubmit={submit} noValidate className="grid-form">
          <FormField id="loginId" label="Student ID" value={form.loginId} onChange={set("loginId")} error={errors.loginId} placeholder="e.g. BE2301" />
          <FormField id="name" label="Full name" value={form.name} onChange={set("name")} error={errors.name} />
          <FormField id="email" label="Student email" type="email" value={form.email} onChange={set("email")} error={errors.email} placeholder="Used for password reset" />
          <FormField id="phone" label="Mobile number" type="tel" inputMode="numeric" prefix="+91" value={form.phone} onChange={set("phone")} error={errors.phone} placeholder="10 digits" />
          <FormField id="roomNo" label="Room number (optional)" value={form.roomNo} onChange={set("roomNo")} error={errors.roomNo} placeholder="e.g. A-101" />
          <div className="form-submit">
            <button className="submit-btn" type="submit" disabled={loading}>{loading ? "Creating…" : "Create student login"}</button>
          </div>
        </form>
        {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
      </section>

      <section className="panel">
        <h2>Students ({students.length})</h2>
        {listError && <div className="feedback error">{listError}</div>}
        {students.length === 0 && !listError ? (
          <p className="hint">No students yet. Add the first one above.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Name</th><th>Room</th><th>Email</th><th>Mobile</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s._id}>
                    <td>{s.loginId}</td>
                    <td>{s.name}</td>
                    <td>{s.roomNo || "-"}</td>
                    <td>{s.email}</td>
                    <td>{s.phone}</td>
                    <td>{s.mustChangePassword ? <span className="tag warn">Not logged in yet</span> : <span className="tag ok">Active</span>}</td>
                    <td><button className="link-btn" onClick={() => reissue(s)}>Reset to default password</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>More features</h2>
        <FeatureGrid
          items={[
            "Mark attendance",
            "Post hostel notice",
            "Approve / reject leave requests",
            "Hostel complaints",
            "Pending fees",
            "Send personal alert",
          ]}
        />
      </section>
    </DashboardLayout>
  );
}
