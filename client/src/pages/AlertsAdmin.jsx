import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import { prettyDateTime } from "../utils/dates.js";

// Shared by the hostel admin and the mess admin. The server decides Hostel or Mess from the role.
export default function AlertsAdmin() {
  const { user } = useAuth();
  const label = user.role === "hostel_admin" ? "Hostel" : "Mess";

  const [students, setStudents] = useState([]);
  const [sent, setSent] = useState(null);
  const [loadError, setLoadError] = useState("");

  const [mode, setMode] = useState("one"); // "one" or "all"
  const [search, setSearch] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [sending, setSending] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);

  const loadSent = () =>
    api("/alerts/sent")
      .then((d) => setSent(d.sent))
      .catch((e) => setLoadError(e.message));

  useEffect(() => {
    api("/alerts/recipients").then((d) => setStudents(d.students)).catch((e) => setLoadError(e.message));
    loadSent();
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? students.filter((s) => `${s.loginId} ${s.name}`.toLowerCase().includes(q)) : students;
  }, [students, search]);

  const validate = () => {
    const e = {};
    if (mode === "one" && !recipientId) e.recipient = "Choose a student.";
    if (title.trim().length < 3 || title.trim().length > 120) e.title = "Title must be 3 to 120 characters.";
    if (body.trim().length < 1) e.body = "Write the message.";
    else if (body.trim().length > 1000) e.body = "Message can be at most 1000 characters.";
    return e;
  };

  const submit = (ev) => {
    ev.preventDefault();
    setMsg(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    if (mode === "all") setConfirmAll(true); // sending to everyone cannot be undone, so ask first
    else send();
  };

  const send = async () => {
    setConfirmAll(false);
    setSending(true);
    try {
      const payload = mode === "all" ? { title, body, toAll: true } : { title, body, recipientId };
      const d = await api("/alerts", { method: "POST", body: payload });
      setMsg({ type: "success", text: d.message });
      setTitle("");
      setBody("");
      setRecipientId("");
      setSearch("");
      loadSent();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout title={`${label} personal alerts`}>
      <section className="panel">
        <h2>Send an alert</h2>
        <p className="hint">An alert goes to the student's own Alerts page, marked as a {label.toLowerCase()} alert. Use it for things meant for one student, such as a fee reminder or a warning.</p>
        <form onSubmit={submit} noValidate>
          <div className="field">
            <label>Send to</label>
            <div className="seg" role="tablist">
              <button type="button" role="tab" aria-selected={mode === "one"} className={`seg-btn neutral ${mode === "one" ? "on" : ""}`} onClick={() => setMode("one")}>One student</button>
              <button type="button" role="tab" aria-selected={mode === "all"} className={`seg-btn neutral ${mode === "all" ? "on" : ""}`} onClick={() => setMode("all")}>All students</button>
            </div>
          </div>

          {mode === "one" && (
            <div className="grid-form">
              <div className="field">
                <label htmlFor="al-search">Find a student</label>
                <div className="input-wrap">
                  <input id="al-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type an ID or name" />
                </div>
              </div>
              <div className="field">
                <label htmlFor="al-student">Student ({shown.length})</label>
                <div className="input-wrap">
                  <select id="al-student" value={recipientId} onChange={(e) => setRecipientId(e.target.value)} className={errors.recipient ? "invalid" : ""}>
                    <option value="">Select a student</option>
                    {shown.map((s) => (
                      <option key={s._id} value={s._id}>{s.loginId} - {s.name}{s.classYear ? ` (${s.classYear})` : ""}</option>
                    ))}
                  </select>
                </div>
                {errors.recipient && <p className="error-text">{errors.recipient}</p>}
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="al-title">Title</label>
            <div className="input-wrap">
              <input id="al-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={errors.title ? "invalid" : ""} placeholder="For example: Hostel fee due this Friday" />
            </div>
            {errors.title && <p className="error-text">{errors.title}</p>}
          </div>
          <div className="field">
            <label htmlFor="al-body">Message</label>
            <div className="input-wrap">
              <textarea id="al-body" rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} className={errors.body ? "invalid" : ""} placeholder="Write the details here" />
            </div>
            <small className="counter">{body.length} / 1000</small>
            {errors.body && <p className="error-text">{errors.body}</p>}
          </div>
          <button className="submit-btn small" type="submit" disabled={sending}>{sending ? "Sending…" : "Send alert"}</button>
        </form>
        {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
      </section>

      <section className="panel">
        <h2>Alerts you have sent</h2>
        <p className="hint">Newest first. "Read by" shows how many students have opened and marked it as read.</p>
        {loadError && <div className="feedback error">{loadError}</div>}
        {!sent && !loadError && <p className="hint">Loading…</p>}
        {sent && sent.length === 0 && <p className="hint">You have not sent any alerts yet.</p>}
        <div className="notice-list">
          {sent && sent.map((a) => (
            <article className="notice" key={a.batchId}>
              <header className="notice-head">
                <h3>{a.title}</h3>
                <span className="tag ok">{a.toAll ? `All students (${a.total})` : `${a.recipientName} (${a.recipientLoginId || "-"})`}</span>
              </header>
              <p className="notice-body">{a.body}</p>
              <footer className="notice-foot">
                <small>{prettyDateTime(a.createdAt)} · Read by {a.read} of {a.total}</small>
              </footer>
            </article>
          ))}
        </div>
      </section>

      {confirmAll && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal">
            <h3>Send to all students?</h3>
            <p>"{title.trim()}" will be sent to every student ({students.length}). It cannot be taken back once sent.</p>
            <div className="modal-actions">
              <button className="ghost-btn" onClick={() => setConfirmAll(false)}>Cancel</button>
              <button className="submit-btn small" onClick={send}>Send to all</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}