const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const {
  PHONE_REGEX,
  EMAIL_REGEX,
  NAME_REGEX,
  PASSWORD_REGEX,
  isAllowedCollegeEmail,
} = require("../utils/validators");

const router = express.Router();

const ADMIN_ROLES = ["hostel_admin", "mess_admin"];

const makeToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

// POST /api/auth/signup  -> ONLY for hostel_admin and mess_admin
router.post("/signup", async (req, res) => {
  try {
    const { role, name, email, phone, password } = req.body;

    if (!ADMIN_ROLES.includes(role)) {
      return res.status(403).json({ message: "Students cannot sign up. Ask your hostel admin for an ID." });
    }
    if (!NAME_REGEX.test(name || "")) {
      return res.status(400).json({ message: "Enter a valid full name (letters only)." });
    }
    if (!EMAIL_REGEX.test(email || "")) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (!isAllowedCollegeEmail(email)) {
      return res.status(400).json({ message: "Please use your official college email." });
    }
    if (!PHONE_REGEX.test(phone || "")) {
      return res.status(400).json({ message: "Phone must be 10 digits and start with 7, 8 or 9." });
    }
    if (!PASSWORD_REGEX.test(password || "")) {
      return res.status(400).json({ message: "Password needs 8+ characters with at least one letter and one number." });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: "An account with this email already exists." });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ role, name, email, phone, password: hashed });

    res.status(201).json({
      token: makeToken(user),
      user: { id: user._id, name: user.name, role: user.role, email: user.email },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// POST /api/auth/login  -> all three roles
// Admins send { role, email, password }. Students send { role: "student", loginId, password }.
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
      if (!EMAIL_REGEX.test(email || "")) {
        return res.status(400).json({ message: "Enter a valid email address." });
      }
      user = await User.findOne({ role, email: email.toLowerCase() });
    }

    // Same message for "no user" and "wrong password" so attackers can't probe which IDs exist.
    const ok = user && (await bcrypt.compare(password, user.password));
    if (!ok) return res.status(401).json({ message: "Incorrect ID/email or password." });

    res.json({
      token: makeToken(user),
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;
