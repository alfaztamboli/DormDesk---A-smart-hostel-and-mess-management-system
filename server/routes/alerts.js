const crypto = require("crypto");
const express = require("express");
const Alert = require("../models/Alert");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const CATEGORY_OF = { hostel_admin: "hostel", mess_admin: "mess" };
const asAdmin = requireRole("hostel_admin", "mess_admin");
const asStudent = requireRole("student");

function checkAlert({ title, body }) {
  if (typeof title !== "string" || title.trim().length < 3 || title.trim().length > 120) {
    return "Title must be 3 to 120 characters.";
  }
  if (typeof body !== "string" || body.trim().length < 1 || body.trim().length > 1000) {
    return "Message must be 1 to 1000 characters.";
  }
  return null;
}

const serverError = (res, err) => {
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid request." });
  console.error(err);
  return res.status(500).json({ message: "Server error. Please try again." });
};

// ---------------- Admin side ----------------

// GET /api/alerts/recipients  -> list for the "choose a student" box (name, ID and class only)
router.get("/recipients", asAdmin, async (req, res) => {
  try {
    const students = await User.find({ role: "student" }).select("loginId name classYear").sort({ loginId: 1 });
    res.json({
      students: students.map((s) => ({ _id: s._id, loginId: s.loginId, name: s.name, classYear: s.classYear })),
    });
  } catch (err) {
    serverError(res, err);
  }
});

// POST /api/alerts  -> send to one student ({ recipientId }) or to everyone ({ toAll: true })
router.post("/", asAdmin, async (req, res) => {
  try {
    const problem = checkAlert(req.body);
    if (problem) return res.status(400).json({ message: problem });

    let recipients;
    const toAll = req.body.toAll === true;
    if (toAll) {
      recipients = await User.find({ role: "student" }).select("name loginId");
      if (recipients.length === 0) return res.status(400).json({ message: "There are no students to send to yet." });
    } else {
      if (typeof req.body.recipientId !== "string" || !req.body.recipientId) {
        return res.status(400).json({ message: "Choose a student, or send to all students." });
      }
      const one = await User.findOne({ _id: req.body.recipientId, role: "student" }).select("name loginId");
      if (!one) return res.status(404).json({ message: "Student not found." });
      recipients = [one];
    }

    const batchId = crypto.randomBytes(12).toString("hex");
    await Alert.insertMany(
      recipients.map((s) => ({
        batchId,
        toAll,
        category: CATEGORY_OF[req.user.role],
        title: req.body.title.trim(),
        body: req.body.body.trim(),
        recipient: s._id,
        recipientName: s.name,
        recipientLoginId: s.loginId,
        sentBy: req.user._id,
        sentByName: req.user.name,
      }))
    );

    res.status(201).json({ message: toAll ? `Alert sent to ${recipients.length} students.` : `Alert sent to ${recipients[0].name}.`, count: recipients.length });
  } catch (err) {
    serverError(res, err);
  }
});

// GET /api/alerts/sent  -> what THIS admin has sent, one row per send, with how many have read it
router.get("/sent", asAdmin, async (req, res) => {
  try {
    const rows = await Alert.find({ sentBy: req.user._id }).sort({ createdAt: -1 }).limit(1000);
    const batches = new Map();
    for (const a of rows) {
      let b = batches.get(a.batchId);
      if (!b) {
        b = {
          batchId: a.batchId,
          toAll: a.toAll,
          category: a.category,
          title: a.title,
          body: a.body,
          createdAt: a.createdAt,
          recipientName: a.recipientName,
          recipientLoginId: a.recipientLoginId,
          total: 0,
          read: 0,
        };
        batches.set(a.batchId, b);
      }
      b.total += 1;
      if (a.readAt) b.read += 1;
    }
    res.json({ sent: [...batches.values()].slice(0, 100) });
  } catch (err) {
    serverError(res, err);
  }
});

// ---------------- Student side ----------------

const shape = (a) => ({
  _id: a._id,
  category: a.category,
  title: a.title,
  body: a.body,
  sentByName: a.sentByName,
  createdAt: a.createdAt,
  read: !!a.readAt,
});

// GET /api/alerts/me  -> the student's own alerts, newest first
router.get("/me", asStudent, async (req, res) => {
  try {
    const alerts = await Alert.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(200);
    res.json({ alerts: alerts.map(shape), unread: alerts.filter((a) => !a.readAt).length });
  } catch (err) {
    serverError(res, err);
  }
});

// GET /api/alerts/unread-count  -> for the badge in the menu
router.get("/unread-count", asStudent, async (req, res) => {
  try {
    res.json({ unread: await Alert.countDocuments({ recipient: req.user._id, readAt: null }) });
  } catch (err) {
    serverError(res, err);
  }
});

// POST /api/alerts/read-all  -> mark every unread alert of this student as read
router.post("/read-all", asStudent, async (req, res) => {
  try {
    await Alert.updateMany({ recipient: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ message: "All alerts marked as read." });
  } catch (err) {
    serverError(res, err);
  }
});

// POST /api/alerts/:id/read  -> mark one alert as read (only the student it was sent to)
router.post("/:id/read", asStudent, async (req, res) => {
  try {
    const alert = await Alert.findOne({ _id: req.params.id, recipient: req.user._id });
    if (!alert) return res.status(404).json({ message: "Alert not found." });
    if (!alert.readAt) {
      alert.readAt = new Date();
      await alert.save();
    }
    res.json({ alert: shape(alert) });
  } catch (err) {
    serverError(res, err);
  }
});

module.exports = router;