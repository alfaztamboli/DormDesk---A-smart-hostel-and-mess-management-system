import { useLocation, Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { MENUS } from "../menu.js";

export default function ComingSoon() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const item = (MENUS[user.role] || []).find((i) => i.path === pathname);

  if (!item) {
    return (
      <DashboardLayout title="Page not found">
        <section className="panel">
          <p className="hint">This page does not exist. Use the menu (three lines, top left) to pick a section.</p>
          <Link className="link-btn" to="/">Go to my dashboard</Link>
        </section>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={item.label}>
      <section className="panel">
        <h2>Coming soon</h2>
        <p className="hint">
          This section is planned and will be built in an upcoming phase. Use the menu (three lines, top left) to go to another section.
        </p>
      </section>
    </DashboardLayout>
  );
}