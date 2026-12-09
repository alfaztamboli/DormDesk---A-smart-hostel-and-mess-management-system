import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import { prettyDateTime } from "../utils/dates.js";
import { STATUS_LABEL, STATUS_TAG } from "../utils/complaints.js";

const TABS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In progress" },
  { key: "resolved", label: "Resolved" },
];

// Shared by the hostel admin and the mess admin. The server only sends each admin their own category.
export default function ComplaintsAdmin() {
  const { user } = useAuth();
  const label = user.role === "hostel_admin" ? "Hostel" : "Mess";

  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");

  const [target, setTarget] = useState(null); // complaint being answered
  const [status, setStatus] = useState("open");
  const [reply, setReply] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/complaints")
      .then((d) => setList(d.complaints))
      .catch((e) => setError(e.message));
  }, []);

  const count = (key) => (list ? (key === "all" ? list.length : list.filter((c) => c.status === key).length) : 0);
  const shown = list ? (tab === "all" ? list : list.filter((c) => c.status === tab)) : [];

  const openRespond = (c) => {
    setTarget(c);
    setStatus(c.status);
    setReply(c.reply || "");
    setFormError("");
  };

  const save = async (ev) => {
    ev.preventDefault();
    if (reply.trim().length > 1000) return setFormError("Reply can be at most 1000 characters.");
    if (status === "resolved" && !reply.trim()) return setFormError("Write a short reply before marking it resolved, so the student knows what was done.");
    setSaving(true);
    setFormError("");
    try {
      const d = await api(`/complaints/${target._id}`, { method: "PUT", body: { status, reply } });
      setList((l) => l.map((c) => (c._id === d.complaint._id ? d.complaint : c)));
      setTarget(null);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title={`${label} complaints`}>
      <section className="panel">
        <div className="toolbar">
          <div className="seg" role="tablist">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={`seg-btn neutral ${tab === t.key ? "on" : ""}`} onClick={() => setTab(t.key)}>
                {t.label} ({count(t.key)})
              </button>
            ))}
          </div>
        </div>
        {error && <div className="feedback error">{error}</div>}
        {!list && !error && <p className="hint">Loading…</p>}
        {list && shown.length === 0 && <p className="hint">{list.length === 0 ? "No complaints yet." : "No complaints in this tab."}</p>}
        <div className="notice-list">
          {shown.map((c) => (
            <article className="notice" key={c._id}>
              <header className="notice-head">
                <h3>{c.subject}</h3>
                <span className={`tag ${STATUS_TAG[c.status]}`}>{STATUS_LABEL[c.status]}</span>
              </header>
              <p className="notice-who">{c.studentName} ({c.studentLoginId || "-"}){c.studentRoom ? ` · Room ${c.studentRoom}` : ""}</p>
              <p className="notice-body">{c.description}</p>
              {c.reply && (
                <div className="reply-box">
                  <span>Your reply{c.repliedByName && c.repliedByName !== user.name ? ` (${c.repliedByName})` : ""}</span>
                  <p>{c.reply}</p>
                </div>
              )}
              <footer className="notice-foot">
                <small>{prettyDateTime(c.createdAt)}</small>
                <button type="button" className="ghost-btn" onClick={() => openRespond(c)}>{c.reply || c.status !== "open" ? "Update" : "Respond"}</button>
              </footer>
            </article>
          ))}
        </div>
      </section>

      {target && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal wide">
            <h3>{target.subject}</h3>
            <p className="hint">From {target.studentName} ({target.studentLoginId || "-"})</p>
            <form onSubmit={save} noValidate>
              <div className="field">
                <label htmlFor="r-status">Status</label>
                <div className="input-wrap">
                  <select id="r-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="open">Open</option>
                    <option value="in_progress">In progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="r-reply">Reply to the student</label>
                <div className="input-wrap">
                  <textarea id="r-reply" rows={5} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1000} placeholder="What will be done, or what was done?" />
                </div>
                <small className="counter">{reply.length} / 1000</small>
              </div>
              {formError && <div className="feedback error">{formError}</div>}
              <div className="modal-actions">
                <button type="button" className="ghost-btn" onClick={() => setTarget(null)}>Cancel</button>
                <button className="submit-btn small" type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}