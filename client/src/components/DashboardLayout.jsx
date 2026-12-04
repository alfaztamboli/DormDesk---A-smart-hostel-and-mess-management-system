import { Link, useNavigate } from "react-router-dom";
import { useAuth, roleLabel } from "../context/AuthContext.jsx";

export default function DashboardLayout({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="page-bg">
      <header className="topbar">
        <div className="topbar-brand">
          Dorm<span>Desk</span>
        </div>
        <div className="topbar-right">
          <div className="who">
            <strong>{user.name}</strong>
            <small>{roleLabel(user.role)}</small>
          </div>
          <Link to="/change-password" className="ghost-btn">Change password</Link>
          <button className="ghost-btn" onClick={onLogout}>Logout</button>
        </div>
      </header>
      <main className="dash">
        <h1 className="dash-title">{title}</h1>
        {children}
      </main>
    </div>
  );
}

// Cards for features from the flowchart that are not built yet.
export function FeatureGrid({ items }) {
  return (
    <div className="feature-grid">
      {items.map((t) => (
        <div className="feature-card" key={t}>
          <span>{t}</span>
          <em>Coming soon</em>
        </div>
      ))}
    </div>
  );
}
