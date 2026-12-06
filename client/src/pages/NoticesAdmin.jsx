import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import NoticeCard from "../components/NoticeCard.jsx";

// Shared by the hostel admin and the mess admin. The server decides the category from the role.
export default function NoticesAdmin() {
  const { user } = useAuth();
  const label = user.role === "hostel_admin" ? "Hostel" : "Mess";

  const [notices, setNotices] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(null); // the notice being edited
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editErrors, setEditErrors] = useState({});
  const [editMsg, setEditMsg] = useState(null);
  const [editSaving, setEditSaving] = useState(false);

  const [deleting, setDeleting] = useState(null); // the notice waiting for confirmation
  const [deleteMsg, setDeleteMsg] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = () =>
    api("/notices")
      .then((d) => setNotices(d.notices))
      .catch((e) => setLoadError(e.message));
  useEffect(() => { load(); }, []);

  const check = (t, b) => {
    const e = {};
    if (t.trim().length < 3 || t.trim().length > 120) e.title = "Title must be 3 to 120 characters.";
    if (b.trim().length < 1) e.body = "Write the message.";
    else if (b.trim().length > 3000) e.body = "Message can be at most 3000 characters.";
    return e;
  };

  const post = async (ev) => {
    ev.preventDefault();
    const e = check(title, body);
    setErrors(e);
    setMsg(null);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const d = await api("/notices", { method: "POST", body: { title, body } });
      setNotices((list) => [d.notice, ...(list || [])]);
      setTitle("");
      setBody("");
      setMsg({ type: "success", text: "Notice posted. Students can see it now." });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (n) => {
    setEditing(n);
    setEditTitle(n.title);
    setEditBody(n.body);
    setEditErrors({});
    setEditMsg(null);
  };

  const saveEdit = async (ev) => {
    ev.preventDefault();
    const e = check(editTitle, editBody);
    setEditErrors(e);
    setEditMsg(null);
    if (Object.keys(e).length) return;
    setEditSaving(true);
    try {
      const d = await api(`/notices/${editing._id}`, { method: "PUT", body: { title: editTitle, body: editBody } });
      setNotices((list) => list.map((n) => (n._id === d.notice._id ? d.notice : n)));
      setEditing(null);
    } catch (err) {
      setEditMsg({ type: "error", text: err.message });
    } finally {
      setEditSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    setDeleteMsg(null);
    try {
      await api(`/notices/${deleting._id}`, { method: "DELETE" });
      setNotices((list) => list.filter((n) => n._id !== deleting._id));
      setDeleting(null);
    } catch (err) {
      setDeleteMsg({ type: "error", text: err.message });
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <DashboardLayout title={`${label} notices`}>
      <section className="panel">
        <h2>Post a notice</h2>
        <p className="hint">Every student will see it, marked as a {label.toLowerCase()} notice.</p>
        <form onSubmit={post} noValidate>
          <div className="field">
            <label htmlFor="n-title">Title</label>
            <div className="input-wrap">
              <input id="n-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={errors.title ? "invalid" : ""} placeholder="For example: Water supply cut on Sunday" />
            </div>
            {errors.title && <p className="error-text">{errors.title}</p>}
          </div>
          <div className="field">
            <label htmlFor="n-body">Message</label>
            <div className="input-wrap">
              <textarea id="n-body" rows={5} value={body} onChange={(e) => setBody(e.target.value)} maxLength={3000} className={errors.body ? "invalid" : ""} placeholder="Write the details here" />
            </div>
            <small className="counter">{body.length} / 3000</small>
            {errors.body && <p className="error-text">{errors.body}</p>}
          </div>
          <button className="submit-btn small" type="submit" disabled={saving}>{saving ? "Posting…" : "Post notice"}</button>
        </form>
        {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
      </section>

      <section className="panel">
        <h2>Your {label.toLowerCase()} notices</h2>
        <p className="hint">Newest first. You can edit or delete only the notices you posted.</p>
        {loadError && <div className="feedback error">{loadError}</div>}
        {!notices && !loadError && <p className="hint">Loading…</p>}
        {notices && notices.length === 0 && <p className="hint">No notices yet.</p>}
        <div className="notice-list">
          {notices && notices.map((n) => <NoticeCard key={n._id} notice={n} onEdit={openEdit} onDelete={(x) => { setDeleting(x); setDeleteMsg(null); }} />)}
        </div>
      </section>

      {editing && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal wide">
            <h3>Edit notice</h3>
            <form onSubmit={saveEdit} noValidate>
              <div className="field">
                <label htmlFor="e-title">Title</label>
                <div className="input-wrap">
                  <input id="e-title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} maxLength={120} className={editErrors.title ? "invalid" : ""} />
                </div>
                {editErrors.title && <p className="error-text">{editErrors.title}</p>}
              </div>
              <div className="field">
                <label htmlFor="e-body">Message</label>
                <div className="input-wrap">
                  <textarea id="e-body" rows={6} value={editBody} onChange={(e) => setEditBody(e.target.value)} maxLength={3000} className={editErrors.body ? "invalid" : ""} />
                </div>
                {editErrors.body && <p className="error-text">{editErrors.body}</p>}
              </div>
              {editMsg && <div className={`feedback ${editMsg.type}`}>{editMsg.text}</div>}
              <div className="modal-actions">
                <button type="button" className="ghost-btn" onClick={() => setEditing(null)}>Cancel</button>
                <button className="submit-btn small" type="submit" disabled={editSaving}>{editSaving ? "Saving…" : "Save changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleting && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal">
            <h3>Delete this notice?</h3>
            <p>"{deleting.title}" will be removed for all students. This cannot be undone.</p>
            {deleteMsg && <div className={`feedback ${deleteMsg.type}`}>{deleteMsg.text}</div>}
            <div className="modal-actions">
              <button className="ghost-btn" onClick={() => setDeleting(null)}>Cancel</button>
              <button className="submit-btn small danger" onClick={confirmDelete} disabled={deleteBusy}>{deleteBusy ? "Deleting…" : "Delete"}</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}