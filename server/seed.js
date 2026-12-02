// Creates ONE test student so you can try the Student login before the admin
// "allocate ID" feature exists. Run once:  npm run seed
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const exists = await User.findOne({ loginId: "STU001" });
  if (exists) {
    console.log("Test student already exists (ID: STU001)");
  } else {
    await User.create({
      role: "student",
      name: "Test Student",
      loginId: "STU001",
      phone: "9876543210",
      password: await bcrypt.hash("Student123", 10),
      mustChangePassword: true,
    });
    console.log("Created test student -> ID: STU001  Password: Student123");
  }
  await mongoose.disconnect();
})();
