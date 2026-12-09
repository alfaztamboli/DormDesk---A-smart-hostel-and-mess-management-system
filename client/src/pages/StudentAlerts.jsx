import { useEffect, useState } from "react";
import { api } from "../api.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import { prettyDateTime } from "../utils/dates.js";

// Tells the menu badge to update right away.
const tellMenu = (unread) => window.dispatchEvent(new CustomEvent("dormdesk:alerts-changed", { detail: { unread } }));

export default function StudentAlerts() {
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/alerts/me")
      .then((d) => setAlerts(d.alerts))
      .catch((e) => setError(e.message));
  }, []);

  const unread = alerts ? alerts.filter((a) => !a.read).length : 0;

  const markRead = async (id) => {
    setError("");
    try {
      await api(`/alerts/${id}/read`, { method: "POST" });
      const next = alerts.map((a) => (a._id === id ? { ...a, read: true } : a));
      setAlerts(next);
      tellMenu(next.filter((a) => !a.read).length);
    } catch (e) {
      setError(e.message);
    }
  };

  const markAll = async () => {
    setBusy(true);
    setError("");
    try {
      await api("/alerts/read-all", { method: "POST" });
      setAlerts((list) => list.map((a) => ({ ...a, read: true })));
      tellMenu(0);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout title="Alerts">
      <section className="panel">
        <div className="toolbar">
          <h2 className="toolbar-title">{alerts ? (unread ? `${unread} unread` : "All caught up") : "Your alerts"}</h2>
          <span className="toolbar-spacer" />
          {unread > 0 && <button className="ghost-btn" onClick={markAll} disabled={busy}>Mark all as read</button>}
        </div>
        {error && <div className="feedback error">{error}</div>}
        {!alerts && !error && <p className="hint">Loading…</p>}
        {alerts && alerts.length === 0 && <p className="hint">You have no alerts.</p>}
        <div className="notice-list">
          {alerts && alerts.map((a) => (
            <article className={`notice ${a.read ? "" : "unread"}`} key={a._id}>
              <header className="notice-head">
                <h3>{a.title}</h3>
                <span className="row-actions">
                  {!a.read && <span className="tag bad">New</span>}
                  <span className={`tag ${a.category === "hostel" ? "ok" : "warn"}`}>{a.category === "hostel" ? "Hostel" : "Mess"}</span>
                </span>
              </header>
              <p className="notice-body">{a.body}</p>
              <footer className="notice-foot">
                <small>{a.sentByName} · {prettyDateTime(a.createdAt)}</small>
                {!a.read && <button type="button" className="ghost-btn" onClick={() => markRead(a._id)}>Mark as read</button>}
              </footer>
            </article>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
}