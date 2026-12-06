import { useEffect, useState } from "react";
import { api } from "../api.js";
import { validators } from "../utils/validators.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import FormField from "../components/FormField.jsx";

const CLASS_OPTIONS = ["FY", "SY", "TY", "BE"];
const EMPTY = { loginId: "", name: "", email: "", phone: "", roomNo: "", classYear: "", admissionYear: "" };

// One set of rules used by BOTH "Add student" and "Edit student".
// Returns an object of error messages (an empty object means everything is fine).
function validateStudent(form) {
  const found = {};
  const checks = { loginId: validators.studentId, name: validators.name, email: validators.email, phone: validators.phone };
  Object.entries(checks).forEach(([k, fn]) => {
    const m = fn(form[k].trim());
    if (m) found[k] = m;
  });
  if (form.roomNo && !/^[A-Za-z0-9 -]{1,10}$/.test(form.roomNo.trim())) found.roomNo = "Letters, numbers, space or - only (max 10).";
  if (!CLASS_OPTIONS.includes(form.classYear)) found.classYear = "Choose FY, SY, TY or BE.";
  const adm = Number(form.admissionYear);
  if (!Number.isInteger(adm) || adm < 2000 || adm > new Date().getFullYear()) found.admissionYear = "Enter a valid year, e.g. 2023.";
  return found;
}

// Phone: digits only (max 10). Admission year: digits only (max 4).
const cleanValue = (k, val) =>
  k === "phone" ? val.replace(/\D/g, "").slice(0, 10) : k === "admissionYear" ? val.replace(/\D/g, "").slice(0, 4) : val;

const toBody = (f) => ({
  loginId: f.loginId.trim(),
  name: f.name.trim(),
  email: f.email.trim(),
  phone: f.phone,
  roomNo: f.roomNo.trim(),
  classYear: f.classYear,
  admissionYear: Number(f.admissionYear),
});

// The input boxes, shared by the Add form and the Edit pop-up.
// "p" is a prefix so the two forms never share the same element ids.
function StudentFields({ p, form, errors, set }) {
  return (
    <>
      <FormField id={`${p}loginId`} label="Student ID" value={form.loginId} onChange={set("loginId")} error={errors.loginId} placeholder="e.g. BE2301" />
      <FormField id={`${p}name`} label="Full name" value={form.name} onChange={set("name")} error={errors.name} />
      <FormField id={`${p}email`} label="Student email" type="email" value={form.email} onChange={set("email")} error={errors.email} placeholder="Used for password reset" />
      <FormField id={`${p}phone`} label="Mobile number" type="tel" inputMode="numeric" prefix="+91" value={form.phone} onChange={set("phone")} error={errors.phone} placeholder="10 digits" />
      <FormField id={`${p}roomNo`} label="Room number (optional)" value={form.roomNo} onChange={set("roomNo")} error={errors.roomNo} placeholder="e.g. A-101" />
      <div className="field">
        <label htmlFor={`${p}classYear`}>Class</label>
        <div className="input-wrap">
          <select id={`${p}classYear`} value={form.classYear} onChange={(e) => set("classYear")(e.target.value)} className={errors.classYear ? "invalid" : ""}>
            <option value="">Select class</option>
            {CLASS_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        {errors.classYear && <p className="error-text">{errors.classYear}</p>}
      </div>
      <FormField id={`${p}admissionYear`} label="Admission year" inputMode="numeric" value={form.admissionYear} onChange={set("admissionYear")} error={errors.admissionYear} placeholder="e.g. 2023" />
    </>
  );
}

export default function HostelAdminDashboard() {
  const [students, setStudents] = useState([]);
  const [listError, setListError] = useState("");

  // Add form
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  // Default-password pop-up
  const [creds, setCreds] = useState(null); // { loginId, name, tempPassword }
  const [copied, setCopied] = useState(false);

  // Edit pop-up
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY);
  const [editErrors, setEditErrors] = useState({});
  const [editMsg, setEditMsg] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

    // Delete pop-up
  const [deleting, setDeleting] = useState(null); // the student waiting for confirmation
  const [deleteMsg, setDeleteMsg] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = () =>
    api("/students")
      .then((d) => setStudents(d.students))
      .catch((e) => setListError(e.message));

  useEffect(() => {
    load();
  }, []);

  const set = (k) => (val) => {
    setForm((f) => ({ ...f, [k]: cleanValue(k, val) }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const setEdit = (k) => (val) => {
    setEditForm((f) => ({ ...f, [k]: cleanValue(k, val) }));
    if (editErrors[k]) setEditErrors((e) => ({ ...e, [k]: "" }));
  };

  // ----- Add a student -----
  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    const found = validateStudent(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const data = await api("/students", { method: "POST", body: toBody(form) });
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

  // ----- Edit a student -----
  const openEdit = (s) => {
    setEditingId(s._id);
    setEditForm({
      loginId: s.loginId || "",
      name: s.name || "",
      email: s.email || "",
      phone: s.phone || "",
      roomNo: s.roomNo || "",
      classYear: s.classYear || "",
      admissionYear: s.admissionYear ? String(s.admissionYear) : "",
    });
    setEditErrors({});
    setEditMsg(null);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setEditMsg(null);
    const found = validateStudent(editForm);
    setEditErrors(found);
    if (Object.keys(found).length) return;

    setEditLoading(true);
    try {
      await api(`/students/${editingId}`, { method: "PUT", body: toBody(editForm) });
      setEditingId(null);
      load();
    } catch (err) {
      setEditMsg({ type: "error", text: err.message });
    } finally {
      setEditLoading(false);
    }
  };

  // ----- Reset a student to the default password -----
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
    // ----- Delete a student -----
  const confirmDelete = async () => {
    setDeleteBusy(true);
    setDeleteMsg(null);
    try {
      await api(`/students/${deleting._id}`, { method: "DELETE" });
      setDeleting(null);
      load();
    } catch (err) {
      setDeleteMsg({ type: "error", text: err.message });
    } finally {
      setDeleteBusy(false);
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
    <DashboardLayout title="Students">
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

      {editingId && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal wide">
            <h3>Edit student</h3>
            <p className="hint">Changes are saved to the database straight away. The student's password is not changed here.</p>
            <form onSubmit={saveEdit} noValidate className="grid-form">
              <StudentFields p="edit-" form={editForm} errors={editErrors} set={setEdit} />
              <div className="modal-actions span-all">
                <button type="button" className="ghost-btn" onClick={() => setEditingId(null)}>Cancel</button>
                <button className="submit-btn small" type="submit" disabled={editLoading}>{editLoading ? "Saving…" : "Save changes"}</button>
              </div>
            </form>
            {editMsg && <div className={`feedback ${editMsg.type}`}>{editMsg.text}</div>}
          </div>
        </div>
      )}

      {deleting && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal">
            <h3>Delete this student?</h3>
            <p><strong>{deleting.name}</strong> ({deleting.loginId}) will be removed, and their login will stop working at once. Their attendance records are deleted too. This cannot be undone.</p>
            <p className="hint">If you only want to change their details or password, use Edit or Reset instead.</p>
            {deleteMsg && <div className={`feedback ${deleteMsg.type}`}>{deleteMsg.text}</div>}
            <div className="modal-actions">
              <button className="ghost-btn" onClick={() => setDeleting(null)}>Cancel</button>
              <button className="submit-btn small danger" onClick={confirmDelete} disabled={deleteBusy}>{deleteBusy ? "Deleting…" : "Delete student"}</button>
            </div>
          </div>
        </div>
      )}

      <section className="panel">
        <h2>Add a student</h2>
        <p className="hint">You choose the Student ID (for example the college roll number). Every new student starts with the same default password and must change it at first login.</p>
        <form onSubmit={submit} noValidate className="grid-form">
          <StudentFields p="add-" form={form} errors={errors} set={set} />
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
                <tr><th>ID</th><th>Name</th><th>Room</th><th>Class (admitted)</th><th>Email</th><th>Mobile</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s._id}>
                    <td>{s.loginId}</td>
                    <td>{s.name}</td>
                    <td>{s.roomNo || "-"}</td>
                    <td>{s.classYear ? `${s.classYear}${s.admissionYear ? ` (${s.admissionYear})` : ""}` : "-"}</td>
                    <td>{s.email}</td>
                    <td>{s.phone}</td>
                    <td>{s.mustChangePassword ? <span className="tag warn">Not logged in yet</span> : <span className="tag ok">Active</span>}</td>
                    <td>
                      <div className="row-actions">
                        <button className="link-btn" onClick={() => openEdit(s)}>Edit</button>
                        <button className="link-btn" onClick={() => reissue(s)}>Reset password</button>
                                                <button className="link-btn" onClick={() => { setDeleting(s); setDeleteMsg(null); }}>Delete</button>
                        
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}