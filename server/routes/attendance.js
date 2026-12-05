const express = require("express");
const User = require("../models/User");
const Attendance = require("../models/Attendance");
const { requireAuth, requireRole } = require("../middleware/auth");
const { todayStr, isAllowedDate } = require("../utils/dates");

const router = express.Router();
router.use(requireAuth); // everything here needs a login

const STATUSES = ["present", "absent"];

// Reads ?date=YYYY-MM-DD (today if missing). Sends the error itself and returns null if it is bad.
function pickDate(req, res) {
  const date = req.query.date || todayStr();
  if (!isAllowedDate(date)) {
    res.status(400).json({ message: "Choose a valid date (not in the future)." });
    return null;
  }
  return date;
}

// GET /api/attendance?date=  -> hostel admin: every student with their mark for that day
router.get("/", requireRole("hostel_admin"), async (req, res) => {
  try {
    const date = pickDate(req, res);
    if (!date) return;

    const students = await User.find({ role: "student" })
      .select("loginId name roomNo classYear")
      .sort({ loginId: 1 });
    const marks = await Attendance.find({ date }).select("student status");
    const statusOf = new Map(marks.map((m) => [String(m.student), m.status]));

    res.json({
      date,
      today: todayStr(),
      students: students.map((s) => ({
        _id: s._id,
        loginId: s.loginId,
        name: s.name,
        roomNo: s.roomNo,
        classYear: s.classYear,
        status: statusOf.get(String(s._id)) || null, // null = not marked yet
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// PUT /api/attendance  -> hostel admin saves marks. Body: { date, records: [{ studentId, status }] }
router.put("/", requireRole("hostel_admin"), async (req, res) => {
  try {
    const { date, records } = req.body;

    if (!isAllowedDate(date)) return res.status(400).json({ message: "Choose a valid date (not in the future)." });
    if (!Array.isArray(records) || records.length === 0) return res.status(400).json({ message: "Mark at least one student before saving." });
    if (records.length > 5000) return res.status(400).json({ message: "Too many records in one save." });
    for (const r of records) {
      if (!r || typeof r.studentId !== "string" || !STATUSES.includes(r.status)) {
        return res.status(400).json({ message: "Each record needs a student and a status of present or absent." });
      }
    }

    // Every student id must belong to a real student (blocks marking admins or made-up ids).
    const ids = [...new Set(records.map((r) => r.studentId))];
    const found = await User.find({ role: "student", _id: { $in: ids } }).select("_id");
    if (found.length !== ids.length) return res.status(400).json({ message: "One or more students were not found." });

    // One database round trip. upsert = update the day's mark if it exists, otherwise create it.
    await Attendance.bulkWrite(
      records.map((r) => ({
        updateOne: {
          filter: { student: r.studentId, date },
          update: { $set: { status: r.status, markedBy: req.user._id } },
          upsert: true,
        },
      }))
    );

    res.json({ message: `Attendance saved for ${ids.length} student${ids.length === 1 ? "" : "s"}.`, date });
  } catch (err) {
    if (err.name === "CastError") return res.status(400).json({ message: "Invalid student." });
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// GET /api/attendance/summary?date=  -> hostel admin AND mess admin: counts only, no names
router.get("/summary", requireRole("hostel_admin", "mess_admin"), async (req, res) => {
  try {
    const date = pickDate(req, res);
    if (!date) return;

    const [total, present, absent] = await Promise.all([
      User.countDocuments({ role: "student" }),
      Attendance.countDocuments({ date, status: "present" }),
      Attendance.countDocuments({ date, status: "absent" }),
    ]);

    res.json({ date, today: todayStr(), total, present, absent, notMarked: Math.max(0, total - present - absent) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// GET /api/attendance/me  -> a student's own record (never anyone else's)
router.get("/me", requireRole("student"), async (req, res) => {
  try {
    const mine = { student: req.user._id };
    const [present, absent, recent] = await Promise.all([
      Attendance.countDocuments({ ...mine, status: "present" }),
      Attendance.countDocuments({ ...mine, status: "absent" }),
      Attendance.find(mine).sort({ date: -1 }).limit(120).select("date status"),
    ]);
    const marked = present + absent;

    res.json({
      present,
      absent,
      marked,
      percentage: marked ? Math.round((present / marked) * 100) : null,
      records: recent.map((r) => ({ date: r.date, status: r.status })), // latest 120 days
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;