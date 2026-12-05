// Attendance is stored by calendar day as text, like "2026-12-05".
// "Today" must be worked out in the HOSTEL's time zone, not the server's. A cloud server
// usually runs in UTC, which is 5 hours 30 minutes behind India, so between midnight and
// 5:30 AM the server's "today" would be yesterday.
const TZ = process.env.APP_TIMEZONE || "Asia/Kolkata";

const todayStr = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ }); // en-CA prints YYYY-MM-DD

// True only for real dates in the form YYYY-MM-DD (rejects 2026-02-31, 2026-13-01, "abc").
function isValidDateStr(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// A date we accept for attendance: real, not before 2000, not in the future.
const isAllowedDate = (s) => isValidDateStr(s) && s >= "2000-01-01" && s <= todayStr();

module.exports = { todayStr, isValidDateStr, isAllowedDate };