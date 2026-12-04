import { Navigate, useLocation } from "react-router-dom";
import { useAuth, dashboardPath } from "../context/AuthContext.jsx";

// Wrap a page in this to control who may open it.
//   <ProtectedRoute roles={["hostel_admin"]}> ... </ProtectedRoute>
export default function ProtectedRoute({ roles, children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <div className="page-center">Loading…</div>;
  if (!user) return <Navigate to="/" replace />;

  // Admin-issued password must be replaced before anything else.
  if (user.mustChangePassword && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }
  // Wrong role: send them to their own dashboard.
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={dashboardPath(user.role)} replace />;
  }
  return children;
}
