const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");
const { sendMail } = require("../utils/mailer");
const {
  PHONE_REGEX,
  EMAIL_REGEX,
  NAME_REGEX,
  PASSWORD_REGEX,
  isAllowedCollegeEmail,
} = require("../utils/validators");

const router = express.Router();

const ADMIN_ROLES = ["hostel_admin", "mess_admin"];
const RESET_MINUTES = 30;

const makeToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

// The shape of user data we send to the browser. Never include the password hash.
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  role: u.role,
  email: u.email,
  loginId: u.loginId,
  phone: u.phone,
  roomNo: u.roomNo,
  classYear: u.classYear,
  admissionYear: u.admissionYear,
  mustChangePassword: u.mustChangePassword,
});

const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");

// ---------- POST /api/auth/signup (admins only) ----------
router.post("/signup", async (req, res) => {
  try {
    const { role, name, email, phone, password } = req.body;

    if (!ADMIN_ROLES.includes(role)) {
      return res.status(403).json({ message: "Students cannot sign up. Ask your hostel admin for an ID." });
    }
    if (!NAME_REGEX.test(name || "")) return res.status(400).json({ message: "Enter a valid full name (letters only)." });
    if (!EMAIL_REGEX.test(email || "")) return res.status(400).json({ message: "Enter a valid email address." });
    if (!isAllowedCollegeEmail(email)) return res.status(400).json({ message: "Please use your official college email." });
    if (!PHONE_REGEX.test(phone || "")) return res.status(400).json({ message: "Phone must be 10 digits and start with 7, 8 or 9." });
    if (!PASSWORD_REGEX.test(password || "")) {
      return res.status(400).json({ message: "Password needs 8+ characters with at least one letter and one number." });
    }

    if (await User.findOne({ email: email.toLowerCase() })) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const user = await User.create({
      role, name, email, phone,
      password: await bcrypt.hash(password, 10),
    });

    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ---------- POST /api/auth/login (all roles) ----------
router.post("/login", async (req, res) => {
  try {
    const { role, email, loginId, password } = req.body;

    if (!["hostel_admin", "mess_admin", "student"].includes(role)) {
      return res.status(400).json({ message: "Invalid role." });
    }
    if (!password) return res.status(400).json({ message: "Password is required." });

    let user;
    if (role === "student") {
      if (!loginId || !/^[A-Za-z0-9_-]{3,30}$/.test(loginId)) {
        return res.status(400).json({ message: "Enter a valid Student ID." });
      }
      user = await User.findOne({ role, loginId });
    } else {
      if (!EMAIL_REGEX.test(email || "")) return res.status(400).json({ message: "Enter a valid email address." });
      user = await User.findOne({ role, email: email.toLowerCase() });
    }

    // Same message for "no user" and "wrong password" so attackers can't probe which IDs exist.
    const ok = user && (await bcrypt.compare(password, user.password));
    if (!ok) return res.status(401).json({ message: "Incorrect ID/email or password." });

    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ---------- GET /api/auth/me (who am I?) ----------
router.get("/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

// ---------- POST /api/auth/change-password (logged in) ----------
// Used for the forced change after first login AND for normal changes later.
router.post("/change-password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !(await bcrypt.compare(currentPassword, req.user.password))) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }
    if (!PASSWORD_REGEX.test(newPassword || "")) {
      return res.status(400).json({ message: "New password needs 8+ characters with at least one letter and one number." });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ message: "New password must be different from the current one." });
    }

    req.user.password = await bcrypt.hash(newPassword, 10);
    req.user.mustChangePassword = false;
    await req.user.save();

    res.json({ message: "Password changed successfully.", user: publicUser(req.user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ---------- POST /api/auth/forgot-password ----------
// Body: { email }. Works for admins AND students (students have a registered email too).
router.post("/forgot-password", async (req, res) => {
  // Always the same answer, whether or not the email exists, so nobody can
  // use this form to discover which emails are registered.
  const generic = { message: "If that email is registered, a reset link has been sent." };
  try {
    const { email } = req.body;
    if (!EMAIL_REGEX.test(email || "")) return res.status(400).json({ message: "Enter a valid email address." });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.json(generic);

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetTokenHash = hashToken(rawToken);
    user.resetTokenExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
    await user.save();

    const link = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password/${rawToken}`;
    await sendMail({
      to: user.email,
      subject: "DormDesk: reset your password",
      text:
        `Hi ${user.name},\n\nWe received a request to reset your DormDesk password.\n` +
        `Open this link within ${RESET_MINUTES} minutes:\n\n${link}\n\n` +
        `If you did not ask for this, you can ignore this email.`,
      html:
        `<p>Hi ${user.name},</p><p>We received a request to reset your DormDesk password.</p>` +
        `<p><a href="${link}">Reset my password</a> (valid for ${RESET_MINUTES} minutes)</p>` +
        `<p>If you did not ask for this, you can ignore this email.</p>`,
    });

    res.json(generic);
  } catch (err) {
    console.error(err);
    res.json(generic); // do not reveal failures either
  }
});

// ---------- POST /api/auth/reset-password/:token ----------
router.post("/reset-password/:token", async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!PASSWORD_REGEX.test(newPassword || "")) {
      return res.status(400).json({ message: "Password needs 8+ characters with at least one letter and one number." });
    }

    const user = await User.findOne({
      resetTokenHash: hashToken(req.params.token),
      resetTokenExpires: { $gt: new Date() },
    });
    if (!user) return res.status(400).json({ message: "This reset link is invalid or has expired." });

    user.password = await bcrypt.hash(newPassword, 10);
    user.mustChangePassword = false;
    user.resetTokenHash = undefined;     // one-time use
    user.resetTokenExpires = undefined;
    await user.save();

    res.json({ message: "Password updated. You can now log in." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;
