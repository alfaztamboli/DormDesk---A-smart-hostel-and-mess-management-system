import { Navigate } from "react-router-dom";
import AuthCard from "../components/AuthCard.jsx";
import { useAuth, dashboardPath } from "../context/AuthContext.jsx";

export default function Home() {
  const { user, checking } = useAuth();

  // Already logged in? Skip the login page.
  if (!checking && user) {
    return <Navigate to={user.mustChangePassword ? "/change-password" : dashboardPath(user.role)} replace />;
  }

  return (
    <main className="hero">
      <div className="hero-content">
        <section className="brand">
          <h1 className="logo">
            Dorm<span>Desk</span>
          </h1>
          <p className="tagline">No Paper, No Queue</p>
          <div className="tagline-line" />
          <p className="brand-desc">
            Attendance, notices, mess, fees and complaints for your hostel, all in one place.
          </p>
        </section>

        <section className="auth-side">
          <AuthCard />
        </section>
      </div>
    </main>
  );
}
