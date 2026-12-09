import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth, roleLabel } from "../context/AuthContext.jsx";
import { MENUS } from "../menu.js";
import { api } from "../api.js";

export default function DashboardLayout({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = MENUS[user.role] || [];
  const close = () => setOpen(false);

  // Students see how many alerts they have not read yet (a badge on the menu).
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (user.role !== "student") return;
    let alive = true;
    api("/alerts/unread-count")
      .then((d) => alive && setUnread(d.unread))
      .catch(() => {}); // the badge is a nicety, so a failure is silently ignored
    const onChange = (e) => setUnread(e.detail.unread);
    window.addEventListener("dormdesk:alerts-changed", onChange);
    return () => {
      alive = false;
      window.removeEventListener("dormdesk:alerts-changed", onChange);
    };
  }, [user.role]);
  // Press Escape to close the menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const onLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="page-bg">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="side-menu"
          >
                        {unread > 0 && <span className="menu-dot" aria-label={`${unread} unread alerts`} />}
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="topbar-brand">
            Dorm<span>Desk</span>
          </div>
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

      {/* Dim background: click it to close the menu */}
      <div className={`drawer-back ${open ? "show" : ""}`} onClick={close} aria-hidden="true" />

      <nav id="side-menu" className={`drawer ${open ? "open" : ""}`} aria-label="Main menu" aria-hidden={!open}>
        <div className="drawer-head">
          <div className="topbar-brand">
            Dorm<span>Desk</span>
          </div>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="5" y1="5" x2="19" y2="19" />
              <line x1="19" y1="5" x2="5" y2="19" />
            </svg>
          </button>
        </div>
        <p className="drawer-role">{roleLabel(user.role)}</p>
        <ul className="drawer-list">
          {items.map((item) => (
            <li key={item.path}>
              <NavLink to={item.path} end className={({ isActive }) => `drawer-link ${isActive ? "active" : ""}`} onClick={close}>
                {item.label}
                                {item.path === "/student/alerts" && unread > 0 && <span className="badge">{unread}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <main className="dash">
        <h1 className="dash-title">{title}</h1>
        {children}
      </main>
    </div>
  );
}