import { useEffect, useState } from "react";
import { api } from "../api.js";
import DashboardLayout from "../components/DashboardLayout.jsx";
import NoticeCard from "../components/NoticeCard.jsx";

const TABS = [
  { key: "all", label: "All" },
  { key: "hostel", label: "Hostel" },
  { key: "mess", label: "Mess" },
];

export default function StudentNotices() {
  const [tab, setTab] = useState("all");
  const [notices, setNotices] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true; // ignore a slow answer if the student has already switched tab
    setNotices(null);
    setError("");
    api(tab === "all" ? "/notices" : `/notices?category=${tab}`)
      .then((d) => alive && setNotices(d.notices))
      .catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [tab]);

  return (
    <DashboardLayout title="Notices">
      <section className="panel">
        <div className="toolbar">
          <div className="seg" role="tablist">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={`seg-btn neutral ${tab === t.key ? "on" : ""}`} onClick={() => setTab(t.key)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {error && <div className="feedback error">{error}</div>}
        {!notices && !error && <p className="hint">Loading…</p>}
        {notices && notices.length === 0 && <p className="hint">No notices here yet.</p>}
        <div className="notice-list">
          {notices && notices.map((n) => <NoticeCard key={n._id} notice={n} showCategory />)}
        </div>
      </section>
    </DashboardLayout>
  );
}