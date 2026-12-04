import DashboardLayout, { FeatureGrid } from "../components/DashboardLayout.jsx";

export default function MessAdminDashboard() {
  return (
    <DashboardLayout title="Mess Admin Dashboard">
      <section className="panel">
        <h2>Coming next</h2>
        <p className="hint">These features from your flowchart will be built one by one.</p>
        <FeatureGrid
          items={[
            "Weekly food menu",
            "Mess complaints",
            "Post mess notice",
            "Pending mess fees",
            "Send personal alert",
          ]}
        />
      </section>
    </DashboardLayout>
  );
}
