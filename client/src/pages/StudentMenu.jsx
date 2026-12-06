import { useEffect, useState } from "react";
import { api } from "../api.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import { MEALS, dayLabel, todayName } from "../utils/menu.js";

function DayCard({ d, isToday }) {
  return (
    <div className={`menu-card ${isToday ? "today" : ""}`}>
      <h3>{dayLabel(d.day)}{isToday && <span className="tag ok">Today</span>}</h3>
      <dl>
        {MEALS.map((m) => (
          <div key={m.key}>
            <dt>{m.label}</dt>
            <dd className={d[m.key] ? "" : "not-set"}>{d[m.key] || "Not set"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function StudentMenu() {
  const [days, setDays] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/menu")
      .then((d) => setDays(d.days))
      .catch((e) => setError(e.message));
  }, []);

  const today = todayName();
  const empty = days && days.every((d) => MEALS.every((m) => !d[m.key]));

  return (
    <DashboardLayout title="Mess menu">
      {error && <div className="feedback error">{error}</div>}
      {!days && !error && <p className="hint">Loading…</p>}
      {empty && <section className="panel"><p className="hint">The mess admin has not set the menu yet.</p></section>}
      {days && !empty && (
        <section className="panel">
          <h2>This week</h2>
          <p className="hint">The same menu repeats every week unless the mess admin changes it.</p>
          <div className="menu-grid">
            {days.map((d) => <DayCard key={d.day} d={d} isToday={d.day === today} />)}
          </div>
        </section>
      )}
    </DashboardLayout>
  );
}