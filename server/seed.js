// Creates (or repairs) ONE test student so you can try the Student login without the admin screen.
// Run:  npm run seed          -> ID: STU001   Password: your DEFAULT_STUDENT_PASSWORD
// Safe to run again: it resets the test student back to the default password and adds an email if missing.
// Change TEST_EMAIL to YOUR real email if you want to test "forgot password" by email.
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const TEST_EMAIL = "stu001@example.com";
const DEFAULT_PASSWORD = process.env.DEFAULT_STUDENT_PASSWORD;
if (!DEFAULT_PASSWORD) {
  console.error("Set DEFAULT_STUDENT_PASSWORD in server/.env first.");
  process.exit(1);
}

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
  const existing = await User.findOne({ loginId: "STU001" });

  if (existing) {
    if (!existing.email) existing.email = TEST_EMAIL; // accounts from Phase 1 had no email
    existing.roomNo = existing.roomNo || "A-101";
    existing.classYear = existing.classYear || "TY";
    existing.admissionYear = existing.admissionYear || 2023;
    existing.password = passwordHash;
    existing.password = passwordHash;
    existing.mustChangePassword = true;
    await existing.save();
    console.log("Test student reset -> ID: STU001  Password: (your DEFAULT_STUDENT_PASSWORD)");
  } else {
    await User.create({
      role: "student",
      name: "Test Student",
      loginId: "STU001",
      email: TEST_EMAIL,
      phone: "9876543210",
      roomNo: "A-101",
      classYear: "TY",
      admissionYear: 2023,
      password: passwordHash,
      mustChangePassword: true,
    });
    console.log("Created test student -> ID: STU001  Password: (your DEFAULT_STUDENT_PASSWORD)");
  }
  await mongoose.disconnect();
})();
