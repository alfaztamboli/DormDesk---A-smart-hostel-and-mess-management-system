// Turns "2026-12-05" into readable text. We add T00:00:00 so the browser reads it as a
// LOCAL date; without it some time zones would show the previous day.
export const prettyDate = (d, short = false) =>
  new Date(`${d}T00:00:00`).toLocaleDateString(
    "en-IN",
    short
      ? { weekday: "short", day: "numeric", month: "short", year: "numeric" }
      : { weekday: "long", day: "numeric", month: "long", year: "numeric" }
  );

  
// Turns a timestamp from the server into text like "6 Dec 2026, 11:30 am".
export const prettyDateTime = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });