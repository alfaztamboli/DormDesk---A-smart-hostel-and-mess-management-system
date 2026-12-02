import AuthCard from "../components/AuthCard.jsx";

export default function Home() {
  return (
    <main className="hero">
      <div className="hero-overlay" />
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
