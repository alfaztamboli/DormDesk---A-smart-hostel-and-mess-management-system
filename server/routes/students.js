const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Attendance = require("../models/Attendance");
const Alert = require("../models/Alert");
const Complaint = require("../models/Complaint");
const { requireAuth, requireRole } = require("../middleware/auth");
const { PHONE_REGEX, EMAIL_REGEX, NAME_REGEX } = require("../utils/validators");

const router = express.Router();

// Every route in this file: logged in AND hostel admin.
router.use(requireAuth, requireRole("hostel_admin"));

const STUDENT_ID_REGEX = /^[A-Za-z0-9_-]{3,30}$/;
const defaultPassword = () => process.env.DEFAULT_STUDENT_PASSWORD;
router.post("/", async (req, res) => {
  try {
    const { loginId, name, email, phone, roomNo, classYear, admissionYear } =
      req.body;

    if (!STUDENT_ID_REGEX.test(loginId || "")) {
      return res
        .status(400)
        .json({ message: "Student ID: 3-30 letters, numbers, - or _." });
    }
    if (!NAME_REGEX.test(name || ""))
      return res.status(400).json({ message: "Enter a valid student name." });
    if (!EMAIL_REGEX.test(email || ""))
      return res.status(400).json({ message: "Enter a valid student email." });
    if (!PHONE_REGEX.test(phone || ""))
      return res
        .status(400)
        .json({ message: "Phone must be 10 digits and start with 7, 8 or 9." });
    if (roomNo && !/^[A-Za-z0-9 -]{1,10}$/.test(roomNo)) {
      return res
        .status(400)
        .json({
          message: "Room number can have letters, numbers, space or -.",
        });
    }
    if (roomNo && !/^[A-Za-z0-9 -]{1,10}$/.test(roomNo)) {
      return res
        .status(400)
        .json({
          message: "Room number can have letters, numbers, space or -.",
        });
    }
    if (!["FY", "SY", "TY", "BE"].includes(classYear)) {
      return res
        .status(400)
        .json({ message: "Choose the student's class: FY, SY, TY or BE." });
    }
    const admYear = Number(admissionYear);
    if (
      !Number.isInteger(admYear) ||
      admYear < 2000 ||
      admYear > new Date().getFullYear()
    ) {
      return res
        .status(400)
        .json({ message: "Enter a valid admission year (for example 2023)." });
    }

    if (await User.findOne({ loginId }))
      return res
        .status(409)
        .json({ message: "This Student ID already exists." });
    if (await User.findOne({ email: email.toLowerCase() }))
      return res
        .status(409)
        .json({ message: "This email is already registered." });

    const tempPassword = defaultPassword();
    const student = await User.create({
      role: "student",
      loginId,
      name,
      email,
      phone,
      roomNo: roomNo || undefined,
      classYear,
      admissionYear: admYear,
      password: await bcrypt.hash(tempPassword, 10),
      mustChangePassword: true,
      createdBy: req.user._id,
    });

    // Returned so the admin can read it out to the student. The database stores only a hash.
    res.status(201).json({
      student: {
        id: student._id,
        loginId,
        name,
        email,
        phone,
        roomNo: student.roomNo,
        classYear,
        admissionYear: admYear,
      },
      tempPassword,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// GET /api/students  -> list all students
router.get("/", async (req, res) => {
  const students = await User.find({ role: "student" })
    .select(
      "loginId name email phone roomNo classYear admissionYear mustChangePassword createdAt",
    )
    .sort({ createdAt: -1 });
  res.json({ students });
});
// PUT /api/students/:id  -> admin edits a student's details (never the password)
router.put("/:id", async (req, res) => {
  try {
    const { loginId, name, email, phone, roomNo, classYear, admissionYear } =
      req.body;

    if (!STUDENT_ID_REGEX.test(loginId || "")) {
      return res
        .status(400)
        .json({ message: "Student ID: 3-30 letters, numbers, - or _." });
    }
    if (!NAME_REGEX.test(name || ""))
      return res.status(400).json({ message: "Enter a valid student name." });
    if (!EMAIL_REGEX.test(email || ""))
      return res.status(400).json({ message: "Enter a valid student email." });
    if (!PHONE_REGEX.test(phone || ""))
      return res
        .status(400)
        .json({ message: "Phone must be 10 digits and start with 7, 8 or 9." });
    if (roomNo && !/^[A-Za-z0-9 -]{1,10}$/.test(roomNo)) {
      return res
        .status(400)
        .json({
          message: "Room number can have letters, numbers, space or -.",
        });
    }
    if (!["FY", "SY", "TY", "BE"].includes(classYear)) {
      return res
        .status(400)
        .json({ message: "Choose the student's class: FY, SY, TY or BE." });
    }
    const admYear = Number(admissionYear);
    if (
      !Number.isInteger(admYear) ||
      admYear < 2000 ||
      admYear > new Date().getFullYear()
    ) {
      return res
        .status(400)
        .json({ message: "Enter a valid admission year (for example 2023)." });
    }

    const student = await User.findOne({ _id: req.params.id, role: "student" });
    if (!student)
      return res.status(404).json({ message: "Student not found." });

    // Another student must not already use this ID or email (the student's own current ones are fine).
    if (await User.findOne({ loginId, _id: { $ne: student._id } })) {
      return res
        .status(409)
        .json({ message: "This Student ID already exists." });
    }
    if (
      await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: student._id },
      })
    ) {
      return res
        .status(409)
        .json({ message: "This email is already registered." });
    }

    student.loginId = loginId;
    student.name = name;
    student.email = email;
    student.phone = phone;
    student.roomNo = roomNo || undefined; // empty box clears the room number
    student.classYear = classYear;
    student.admissionYear = admYear;
    await student.save();

    res.json({
      student: {
        id: student._id,
        loginId,
        name,
        email,
        phone,
        roomNo: student.roomNo,
        classYear,
        admissionYear: admYear,
      },
    });
  } catch (err) {
    if (err.name === "CastError")
      return res.status(400).json({ message: "Invalid student." });
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});
// POST /api/students/:id/reset-password  -> admin puts a student back on the default password
router.post("/:id/reset-password", async (req, res) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: "student" });
    if (!student)
      return res.status(404).json({ message: "Student not found." });

    const tempPassword = defaultPassword();
    student.password = await bcrypt.hash(tempPassword, 10);
    student.mustChangePassword = true;
    await student.save();

    res.json({ tempPassword });
  } catch {
    res.status(400).json({ message: "Invalid student." });
  }
});

// DELETE /api/students/:id  -> admin removes a student for good, together with their attendance
router.delete("/:id", async (req, res) => {
  try {
    // role: "student" means an admin account can never be deleted through this route.
    const student = await User.findOne({ _id: req.params.id, role: "student" });
    if (!student) return res.status(404).json({ message: "Student not found." });

    await student.deleteOne();
    // Attendance counts are taken straight from these records, so leftovers would make
    // "present + absent" larger than the number of students.
    const removed = await Attendance.deleteMany({ student: student._id });
      await Alert.deleteMany({ recipient: student._id }); 
      await Complaint.deleteMany({ student: student._id }); 
    res.json({ message: "Student deleted.", attendanceRemoved: removed.deletedCount || 0 });
  } catch (err) {
    if (err.name === "CastError") return res.status(400).json({ message: "Invalid student." });
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;
