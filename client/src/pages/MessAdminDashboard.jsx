import DashboardLayout from "../components/DashboardLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function MessAdminDashboard() {
  const { user } = useAuth();
  return (
    <DashboardLayout title="Mess Admin Dashboard">
      <section className="panel">
        <h2>Welcome, {user.name}</h2>
        <p className="hint">Open the menu (three lines, top left) to go to a section.</p>
      </section>
    </DashboardLayout>
  );
}