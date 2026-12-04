import DashboardLayout, { FeatureGrid } from "../components/DashboardLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function StudentDashboard() {
  const { user } = useAuth();
  return (
    <DashboardLayout title={`Welcome, ${user.name}`}>
      <section className="panel">
        <h2>Your account</h2>
        <p className="hint">Student ID: <strong>{user.loginId}</strong></p>
      </section>
      <section className="panel">
        <h2>Coming next</h2>
        <p className="hint">These features from your flowchart will be built one by one.</p>
        <FeatureGrid
          items={[
            "Mess and hostel notices",
            "Pending fees",
            "Make a complaint",
            "Daily attendance",
            "Alerts for you",
          ]}
        />
      </section>
    </DashboardLayout>
  );
}
