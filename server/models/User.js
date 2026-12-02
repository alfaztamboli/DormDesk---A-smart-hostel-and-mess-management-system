const mongoose = require("mongoose");

// One collection for all three roles. "role" decides what each person can do later.
const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["hostel_admin", "mess_admin", "student"],
      required: true,
    },
    name: { type: String, required: true, trim: true },
    // Admins log in with email; students log in with the ID the admin gave them.
    email: { type: String, lowercase: true, trim: true, sparse: true, unique: true },
    loginId: { type: String, trim: true, sparse: true, unique: true }, // students only
    phone: { type: String, required: true },
    password: { type: String, required: true }, // always stored hashed
    mustChangePassword: { type: Boolean, default: false }, // true for admin-issued initial passwords
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
