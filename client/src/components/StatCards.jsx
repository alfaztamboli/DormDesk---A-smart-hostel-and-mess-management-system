// A row of big-number boxes.  items = [{ label: "Present", value: 12, tone: "present" }, ...]
// tone is optional: "present" (green) or "absent" (red).
export default function StatCards({ items }) {
  return (
    <div className="stat-grid">
      {items.map(({ label, value, tone }) => (
        <div className={`stat-card ${tone || ""}`} key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}