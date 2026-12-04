const mongoose = require("mongoose");

// One collection for all three roles. "role" decides what each person can do.
const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["hostel_admin", "mess_admin", "student"],
      required: true,
    },
    name: { type: String, required: true, trim: true },
    // Everyone has an email now: admins log in with it, and students need one
    // so the "forgot password" link has somewhere to go.
    // Not "required" here on purpose: accounts created in Phase 1 (e.g. the seeded test student)
    // have no email, and a required field would make saving them fail. The routes
    // enforce an email for every NEW account. sparse+unique matches the Phase 1 database index.
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    loginId: { type: String, trim: true, sparse: true, unique: true }, // students only
    phone: { type: String, required: true },
    password: { type: String, required: true }, // always stored hashed
    mustChangePassword: { type: Boolean, default: false }, // true for admin-issued passwords

    // Student details filled in by the hostel admin
    roomNo: { type: String, trim: true },
     classYear: { type: String, enum: ["FY", "SY", "TY", "BE"] },
    admissionYear: { type: Number },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Forgot-password: we store only a HASH of the token, never the token itself.
    resetTokenHash: { type: String },
    resetTokenExpires: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
