// Shared by the mess admin's editor and the student's menu page.
export const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
export const MEALS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "snacks", label: "Snacks" },
  { key: "dinner", label: "Dinner" },
];
export const dayLabel = (d) => d.charAt(0).toUpperCase() + d.slice(1);

// Today's weekday in India, as "monday" ... "sunday".
export const todayName = () =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Asia/Kolkata" }).format(new Date()).toLowerCase();