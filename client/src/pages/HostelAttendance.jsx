import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { prettyDate } from "../utils/dates.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import StatCards from "../components/StatCards.jsx";

export default function HostelAttendance() {
  const [date, setDate] = useState(""); // stays empty until the server tells us today's date
  const [today, setToday] = useState("");
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({}); // { studentId: "present" | "absent" }
  const [dirty, setDirty] = useState(false); // true when there are unsaved changes
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = async (d) => {
    setLoading(true);
    setMsg(null);
    try {
      const data = await api(`/attendance${d ? `?date=${d}` : ""}`);
      setDate(data.date);
      setToday(data.today);
      setStudents(data.students);
      setMarks(Object.fromEntries(data.students.filter((s) => s.status).map((s) => [s._id, s.status])));
      setDirty(false);
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Warn before the browser tab is closed or refreshed with unsaved marks.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const changeDate = (e) => {
    const d = e.target.value;
    if (!d) return; // the browser sends "" when the box is cleared
    if (dirty && !window.confirm("You have unsaved changes for this day. Switch the date and lose them?")) return;
    load(d);
  };

  const mark = (id, status) => {
    setMarks((m) => ({ ...m, [id]: status }));
    setDirty(true);
    setMsg(null);
  };

  // Only touches students who have no mark yet, so marks you already set are never overwritten.
  const markRestPresent = () => {
    setMarks((m) => {
      const next = { ...m };
      students.forEach((s) => {
        if (!next[s._id]) next[s._id] = "present";
      });
      return next;
    });
    setDirty(true);
    setMsg(null);
  };

  const save = async () => {
    const records = Object.entries(marks).map(([studentId, status]) => ({ studentId, status }));
    if (records.length === 0) {
      setMsg({ type: "error", text: "Mark at least one student before saving." });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const data = await api("/attendance", { method: "PUT", body: { date, records } });
      setDirty(false);
      setMsg({ type: "success", text: data.message });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    students.forEach((s) => {
      if (marks[s._id] === "present") present++;
      else if (marks[s._id] === "absent") absent++;
    });
    return { total: students.length, present, absent, notMarked: students.length - present - absent };
  }, [students, marks]);

  const shown = students.filter((s) => {
    const q = filter.trim().toLowerCase();
    return !q || s.name.toLowerCase().includes(q) || (s.loginId || "").toLowerCase().includes(q) || (s.roomNo || "").toLowerCase().includes(q);
  });

  const saveButton = (
    <button className="submit-btn small" onClick={save} disabled={saving || loading || students.length === 0}>
      {saving ? "Saving…" : dirty ? "Save attendance" : "Save"}
    </button>
  );

  return (
    <DashboardLayout title="Attendance">
      <section className="panel">
        <div className="toolbar">
          <div className="field date-field">
            <label htmlFor="att-date">Date</label>
            <div className="input-wrap">
              <input id="att-date" type="date" value={date} max={today || undefined} onChange={changeDate} disabled={!date} />
            </div>
          </div>
          {date && <p className="hint toolbar-note">{prettyDate(date)}</p>}
        </div>

        <StatCards
          items={[
            { label: "Total students", value: counts.total },
            { label: "Present", value: counts.present, tone: "present" },
            { label: "Absent", value: counts.absent, tone: "absent" },
            { label: "Not marked", value: counts.notMarked },
          ]}
        />

        <div className="toolbar">
          <button className="ghost-btn" onClick={markRestPresent} disabled={loading || students.length === 0}>
            Mark all unmarked as Present
          </button>
          {saveButton}
          {dirty && <span className="unsaved">Unsaved changes</span>}
        </div>
        {msg && <div className={`feedback ${msg.type}`}>{msg.text}</div>}
      </section>

      <section className="panel">
        <div className="toolbar">
          <h2 className="toolbar-title">Students ({students.length})</h2>
          <div className="toolbar-spacer" />
          <div className="input-wrap search-box">
            <input type="search" placeholder="Search name, ID or room" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Search students" />
          </div>
        </div>

        {loading && students.length === 0 ? (
          <p className="hint">Loading…</p>
        ) : students.length === 0 ? (
          <p className="hint">No students yet. Add students from the Students page first.</p>
        ) : shown.length === 0 ? (
          <p className="hint">No student matches your search.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Name</th><th>Room</th><th>Class</th><th>Attendance</th></tr>
              </thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s._id}>
                    <td>{s.loginId}</td>
                    <td>{s.name}</td>
                    <td>{s.roomNo || "-"}</td>
                    <td>{s.classYear || "-"}</td>
                    <td>
                      <div className="seg" role="group" aria-label={`Attendance for ${s.name}`}>
                        <button type="button" className={`seg-btn present ${marks[s._id] === "present" ? "on" : ""}`} aria-pressed={marks[s._id] === "present"} onClick={() => mark(s._id, "present")}>
                          Present
                        </button>
                        <button type="button" className={`seg-btn absent ${marks[s._id] === "absent" ? "on" : ""}`} aria-pressed={marks[s._id] === "absent"} onClick={() => mark(s._id, "absent")}>
                          Absent
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {students.length > 0 && <div className="toolbar bottom-bar">{saveButton}</div>}
      </section>
    </DashboardLayout>
  );
}