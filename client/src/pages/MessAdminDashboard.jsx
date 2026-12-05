import { useEffect, useState } from "react";
import { api } from "../api.js";
import { prettyDate } from "../utils/dates.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import StatCards from "../components/StatCards.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function MessAdminDashboard() {
  const { user } = useAuth();
  const [date, setDate] = useState(""); // empty until the server tells us today's date
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async (d) => {
    setLoading(true);
    setError("");
    try {
      const data = await api(`/attendance/summary${d ? `?date=${d}` : ""}`);
      setSummary(data);
      setDate(data.date);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const isToday = summary && summary.date === summary.today;

  return (
    <DashboardLayout title="Mess Admin Dashboard">
      <section className="panel">
        <h2>Welcome, {user.name}</h2>
        <p className="hint">Open the menu (three lines, top left) to go to a section.</p>
      </section>

      <section className="panel">
        <h2>{summary ? (isToday ? "Hostel attendance today" : `Hostel attendance on ${prettyDate(summary.date, true)}`) : "Hostel attendance"}</h2>
        <p className="hint">Marked by the hostel admin. Use this to plan meals.</p>

        <div className="toolbar">
          <div className="field date-field">
            <label htmlFor="mess-date">Date</label>
            <div className="input-wrap">
              <input id="mess-date" type="date" value={date} max={summary ? summary.today : undefined} disabled={!date} onChange={(e) => e.target.value && load(e.target.value)} />
            </div>
          </div>
          <button className="ghost-btn" onClick={() => load(date)} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {error && <div className="feedback error">{error}</div>}

        {summary && (
          <>
            <StatCards
              items={[
                { label: "Total students", value: summary.total },
                { label: "Present", value: summary.present, tone: "present" },
                { label: "Absent", value: summary.absent, tone: "absent" },
                { label: "Not marked yet", value: summary.notMarked },
              ]}
            />
            {summary.total === 0 && <p className="hint">No students have been added yet.</p>}
            {summary.total > 0 && summary.notMarked > 0 && (
              <p className="hint">
                {summary.notMarked} student{summary.notMarked === 1 ? " is" : "s are"} not marked yet, so these counts may still change.
              </p>
            )}
          </>
        )}
      </section>
    </DashboardLayout>
  );
}