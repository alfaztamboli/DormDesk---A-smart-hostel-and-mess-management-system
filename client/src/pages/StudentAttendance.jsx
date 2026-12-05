import { useEffect, useState } from "react";
import { api } from "../api.js";
import { prettyDate } from "../utils/dates.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import StatCards from "../components/StatCards.jsx";

export default function StudentAttendance() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/attendance/me")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <DashboardLayout title="My attendance">
      {error && <div className="feedback error">{error}</div>}
      {!data && !error && <p className="hint">Loading…</p>}

      {data && (
        <>
          <section className="panel">
            <StatCards
              items={[
                { label: "Days present", value: data.present, tone: "present" },
                { label: "Days absent", value: data.absent, tone: "absent" },
                { label: "Attendance", value: data.percentage === null ? "-" : `${data.percentage}%` },
              ]}
            />
            <p className="hint">Based on the days your hostel admin has marked.</p>
          </section>

          <section className="panel">
            <h2>Daily record</h2>
            {data.records.length === 0 ? (
              <p className="hint">No attendance has been marked for you yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {data.records.map((r) => (
                      <tr key={r.date}>
                        <td>{prettyDate(r.date, true)}</td>
                        <td>{r.status === "present" ? <span className="tag ok">Present</span> : <span className="tag bad">Absent</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {data.records.length === 120 && <p className="hint">Showing your latest 120 days.</p>}
          </section>
        </>
      )}
    </DashboardLayout>
  );
}