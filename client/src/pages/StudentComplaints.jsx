import { useEffect, useState } from "react";
import { api } from "../api.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import { prettyDateTime } from "../utils/dates.js";
import { STATUS_LABEL, STATUS_TAG } from "../utils/complaints.js";

export default function StudentComplaints() {
  const [list, setList] = useState(null);
  const [loadError, setLoadError] = useState("");

  const [category, setCategory] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [sending, setSending] = useState(false);

  const [withdrawing, setWithdrawing] = useState(null); // complaint waiting for confirmation
  const [withdrawMsg, setWithdrawMsg] = useState(null);
  const [withdrawBusy, setWithdrawBusy] = useState(false);

  useEffect(() => {
    api("/complaints/me")
      .then((d) => setList(d.complaints))
      .catch((e) => setLoadError(e.message));
  }, []);

  const submit = async (ev) => {
    ev.preventDefault();
    setMsg(null);
    const e = {};
    if (!category) e.category = "Choose Hostel or Mess.";
    if (subject.trim().length < 3 || subject.trim().length > 120) e.subject = "Subject must be 3 to 120 characters.";
    if (description.trim().length < 1) e.description = "Describe the problem.";
    else if (description.trim().length > 2000) e.description = "Description can be at most 2000 characters.";
    setErrors(e);
    if (Object.keys(e).length) return;

    setSending(true);
    try {
      const d = await api("/complaints", { method: "POST", body: { category, subject, description } });
      setList((l) => [d.complaint, ...(l || [])]);
      setCategory("");
      setSubject("");
      setDescription("");
      setMsg({ type: "success", text: "Complaint sent. You can follow its status below." });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }
  };

  const confirmWithdraw = async () => {
    setWithdrawBusy(true);
    setWithdrawMsg(null);
    try {
      await api(`/complaints/${withdrawing._id}`, { method: "DELETE" });
      setList((l) => l.filter((c) => c._id !== withdrawing._id));
      setWithdrawing(null);
    } catch (err) {
      setWithdrawMsg({ type: "error", text: err.message });
    } finally {
      setWithdrawBusy(false);
    }
  };

  return (
    <DashboardLayout title="Complaints">
      <section className="panel">
        <h2>Raise a complaint</h2>
        <p className="hint">Hostel complaints go to the hostel admin and mess complaints go to the mess admin. They will see your name, ID and room.</p>
        <form onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="c-cat">About</label>
            <div className="input-wrap">
              <select id="c-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={errors.category ? "invalid" : ""}>
                <option value="">Select one</option>
                <option value="hostel">Hostel (rooms, water, electricity, cleanliness)</option>
                <option value="mess">Mess (food quality, hygiene, timings)</option>
              </select>
            </div>
            {errors.category && <p className="error-text">{errors.category}</p>}
          </div>
          <div className="field">
            <label htmlFor="c-subject">Subject</label>
            <div className="input-wrap">
              <input id="c-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} className={errors.subject ? "invalid" : ""} placeholder="For example: Tap leaking in room" />
            </div>
            {errors.subject && <p className="error-text">{errors.subject}</p>}
          </div>
          <div className="field">
            <label htmlFor="c-desc">Details</label>
            <div className="input-wrap">
              <textarea id="c-desc" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} className={errors.description ? "invalid" : ""} placeholder="What is the problem, and since when?" />
            </div>
            <small className="counter">{description.length} / 2000</small>
            {errors.description && <p className="error-text">{errors.description}</p>}
          </div>
          <button className="submit-btn small" type="submit" disabled={sending}>{sending ? "Sending…" : "Send complaint"}</button>
        </form>
        {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
      </section>

      <section className="panel">
        <h2>Your complaints</h2>
        <p className="hint">Newest first. You can withdraw a complaint only until the admin starts handling it.</p>
        {loadError && <div className="feedback error">{loadError}</div>}
        {!list && !loadError && <p className="hint">Loading…</p>}
        {list && list.length === 0 && <p className="hint">You have not raised any complaints.</p>}
        <div className="notice-list">
          {list && list.map((c) => (
            <article className="notice" key={c._id}>
              <header className="notice-head">
                <h3>{c.subject}</h3>
                <span className="row-actions">
                  <span className={`tag ${c.category === "hostel" ? "ok" : "warn"}`}>{c.category === "hostel" ? "Hostel" : "Mess"}</span>
                  <span className={`tag ${STATUS_TAG[c.status]}`}>{STATUS_LABEL[c.status]}</span>
                </span>
              </header>
              <p className="notice-body">{c.description}</p>
              {c.reply && (
                <div className="reply-box">
                  <span>Reply from {c.repliedByName || "admin"}</span>
                  <p>{c.reply}</p>
                </div>
              )}
              <footer className="notice-foot">
                <small>{prettyDateTime(c.createdAt)}</small>
                {c.status === "open" && !c.reply && (
                  <button type="button" className="ghost-btn" onClick={() => { setWithdrawing(c); setWithdrawMsg(null); }}>Withdraw</button>
                )}
              </footer>
            </article>
          ))}
        </div>
      </section>

      {withdrawing && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal">
            <h3>Withdraw this complaint?</h3>
            <p>"{withdrawing.subject}" will be removed and the admin will no longer see it.</p>
            {withdrawMsg && <div className={`feedback ${withdrawMsg.type}`}>{withdrawMsg.text}</div>}
            <div className="modal-actions">
              <button className="ghost-btn" onClick={() => setWithdrawing(null)}>Cancel</button>
              <button className="submit-btn small danger" onClick={confirmWithdraw} disabled={withdrawBusy}>{withdrawBusy ? "Withdrawing…" : "Withdraw"}</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}