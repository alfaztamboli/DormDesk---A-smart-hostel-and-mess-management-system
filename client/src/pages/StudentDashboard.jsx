import DashboardLayout from "../components/DashboardLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const CLASS_NAMES = {
  FY: "First Year (FY)",
  SY: "Second Year (SY)",
  TY: "Third Year (TY)",
  BE: "Final Year (BE)",
};

export default function StudentDashboard() {
  const { user } = useAuth();

  const rows = [
    ["Student ID", user.loginId],
    ["Name", user.name],
    ["Class", CLASS_NAMES[user.classYear]],
    ["Admission year", user.admissionYear],
    ["Room number", user.roomNo],
    ["Email", user.email],
    ["Mobile", user.phone ? `+91 ${user.phone}` : null],
  ];

  return (
    <DashboardLayout title={`Welcome, ${user.name}`}>
      <section className="panel">
        <h2>Your details</h2>
        <div className="info-grid">
          {rows.map(([label, value]) => (
            <div className="info-item" key={label}>
              <span>{label}</span>
              <strong>{value || "Not set"}</strong>
            </div>
          ))}
        </div>
        <p className="hint">These details are entered by your hostel admin. Open the menu (three lines, top left) to go to a section.</p>
      </section>
    </DashboardLayout>
  );
}