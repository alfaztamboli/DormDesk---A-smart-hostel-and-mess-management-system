const express = require("express");
const Complaint = require("../models/Complaint");
const { STATUSES } = Complaint;
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const CATEGORY_OF = { hostel_admin: "hostel", mess_admin: "mess" };
const asAdmin = requireRole("hostel_admin", "mess_admin");
const asStudent = requireRole("student");
const MAX_UNRESOLVED = 10; // stops one student from flooding the admins

const serverError = (res, err) => {
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid request." });
  console.error(err);
  return res.status(500).json({ message: "Server error. Please try again." });
};

// What a student gets back about their own complaint.
const forStudent = (c) => ({
  _id: c._id,
  category: c.category,
  subject: c.subject,
  description: c.description,
  status: c.status,
  reply: c.reply || "",
  repliedByName: c.repliedByName || "",
  repliedAt: c.repliedAt || null,
  createdAt: c.createdAt,
});

// What an admin gets back: the same, plus who complained.
const forAdmin = (c) => ({
  ...forStudent(c),
  studentName: c.studentName,
  studentLoginId: c.studentLoginId || "",
  studentRoom: c.studentRoom || "",
});

// ---------------- Student side ----------------

// POST /api/complaints  -> a student files a complaint
router.post("/", asStudent, async (req, res) => {
  try {
    const { category, subject, description } = req.body;
    if (!["hostel", "mess"].includes(category)) {
      return res.status(400).json({ message: "Choose whether this is a hostel or a mess complaint." });
    }
    if (typeof subject !== "string" || subject.trim().length < 3 || subject.trim().length > 120) {
      return res.status(400).json({ message: "Subject must be 3 to 120 characters." });
    }
    if (typeof description !== "string" || description.trim().length < 1 || description.trim().length > 2000) {
      return res.status(400).json({ message: "Description must be 1 to 2000 characters." });
    }

    const pending = await Complaint.countDocuments({ student: req.user._id, status: { $in: ["open", "in_progress"] } });
    if (pending >= MAX_UNRESOLVED) {
      return res.status(400).json({ message: `You already have ${MAX_UNRESOLVED} unresolved complaints. Please wait for some to be resolved.` });
    }

    const complaint = await Complaint.create({
      student: req.user._id,
      studentName: req.user.name,
      studentLoginId: req.user.loginId,
      studentRoom: req.user.roomNo,
      category,
      subject: subject.trim(),
      description: description.trim(),
    });
    res.status(201).json({ complaint: forStudent(complaint) });
  } catch (err) {
    serverError(res, err);
  }
});

// GET /api/complaints/me  -> the student's own complaints, newest first
router.get("/me", asStudent, async (req, res) => {
  try {
    const list = await Complaint.find({ student: req.user._id }).sort({ createdAt: -1 }).limit(200);
    res.json({ complaints: list.map(forStudent) });
  } catch (err) {
    serverError(res, err);
  }
});

// DELETE /api/complaints/:id  -> a student withdraws their own complaint, only while it is still untouched (open)
router.delete("/:id", asStudent, async (req, res) => {
  try {
    const c = await Complaint.findOne({ _id: req.params.id, student: req.user._id });
    if (!c) return res.status(404).json({ message: "Complaint not found." });
    if (c.status !== "open" || c.reply) {
      return res.status(400).json({ message: "This complaint is already being handled, so it can no longer be withdrawn." });
    }
    await c.deleteOne();
    res.json({ message: "Complaint withdrawn." });
  } catch (err) {
    serverError(res, err);
  }
});

// ---------------- Admin side ----------------

// GET /api/complaints  -> only the complaints of the admin's own category (the browser cannot widen this)
router.get("/", asAdmin, async (req, res) => {
  try {
    const list = await Complaint.find({ category: CATEGORY_OF[req.user.role] }).sort({ createdAt: -1 }).limit(300);
    res.json({ complaints: list.map(forAdmin) });
  } catch (err) {
    serverError(res, err);
  }
});

// PUT /api/complaints/:id  -> the admin sets the status and/or writes a reply. Body: { status, reply }
router.put("/:id", asAdmin, async (req, res) => {
  try {
    const { status, reply } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: "Choose a valid status." });
    if (reply !== undefined && (typeof reply !== "string" || reply.trim().length > 1000)) {
      return res.status(400).json({ message: "Reply can be at most 1000 characters." });
    }

    const c = await Complaint.findById(req.params.id);
    if (!c) return res.status(404).json({ message: "Complaint not found." });
    if (c.category !== CATEGORY_OF[req.user.role]) {
      return res.status(403).json({ message: "This complaint belongs to the other section." });
    }

    // If the browser sends no reply field, the existing reply is kept as it is.
    const replyGiven = reply !== undefined;
    const newReply = replyGiven ? reply.trim() : c.reply || "";
    if (status === "resolved" && !newReply) {
      return res.status(400).json({ message: "Write a short reply before marking it resolved, so the student knows what was done." });
    }

    c.status = status;
    if (replyGiven && newReply !== (c.reply || "")) {
      c.reply = newReply;
      c.repliedByName = newReply ? req.user.name : undefined;
      c.repliedAt = newReply ? new Date() : undefined;
    }
    await c.save();
    res.json({ complaint: forAdmin(c) });
  } catch (err) {
    serverError(res, err);
  }
});

module.exports = router;