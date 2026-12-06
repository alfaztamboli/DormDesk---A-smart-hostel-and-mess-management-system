import { useEffect, useState } from "react";
import { api } from "../api.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import { MEALS, dayLabel, todayName } from "../utils/menu.js";

const MAX = 200;

export default function MessMenuAdmin() {
  const [days, setDays] = useState(null); // what is being edited
  const [saved, setSaved] = useState(null); // what is in the database
  const [loadError, setLoadError] = useState("");
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/menu")
      .then((d) => { setDays(d.days); setSaved(JSON.stringify(d.days)); })
      .catch((e) => setLoadError(e.message));
  }, []);

  const change = (day, meal, value) => {
    setDays((list) => list.map((d) => (d.day === day ? { ...d, [meal]: value } : d)));
    setMsg(null);
  };

  const dirty = days && JSON.stringify(days) !== saved;

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api("/menu", { method: "PUT", body: { days } });
      setSaved(JSON.stringify(days));
      setMsg({ type: "success", text: "Weekly menu saved. Students can see it now." });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const today = todayName();

  return (
    <DashboardLayout title="Weekly menu">
      <section className="panel">
        <h2>Set the weekly menu</h2>
        <p className="hint">This menu repeats every week until you change it. Leave a meal empty if it is not served. Each meal can have up to {MAX} characters.</p>
        {loadError && <div className="feedback error">{loadError}</div>}
        {!days && !loadError && <p className="hint">Loading…</p>}

        {days && (
          <>
            <div className="menu-edit">
              {days.map((d) => (
                <div className={`menu-day ${d.day === today ? "today" : ""}`} key={d.day}>
                  <h3>{dayLabel(d.day)}{d.day === today && <span className="tag ok">Today</span>}</h3>
                  <div className="menu-fields">
                    {MEALS.map((m) => (
                      <div className="field" key={m.key}>
                        <label htmlFor={`${d.day}-${m.key}`}>{m.label}</label>
                        <div className="input-wrap">
                          <input id={`${d.day}-${m.key}`} value={d[m.key]} maxLength={MAX} onChange={(e) => change(d.day, m.key, e.target.value)} placeholder="e.g. Poha, tea" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="toolbar bottom-bar">
              <button className="submit-btn small" onClick={save} disabled={saving || !dirty}>{saving ? "Saving…" : "Save menu"}</button>
              {dirty && <span className="unsaved">You have unsaved changes.</span>}
            </div>
            {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
          </>
        )}
      </section>
    </DashboardLayout>
  );
}