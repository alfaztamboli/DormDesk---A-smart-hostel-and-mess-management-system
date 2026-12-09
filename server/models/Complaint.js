const mongoose = require("mongoose");

const STATUSES = ["open", "in_progress", "resolved"];

const complaintSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Text copies, so the admin sees who complained without a second lookup.
    studentName: { type: String, required: true },
    studentLoginId: { type: String },
    studentRoom: { type: String },

    category: { type: String, enum: ["hostel", "mess"], required: true }, // chosen by the student, decides which admin sees it
    subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },

    status: { type: String, enum: STATUSES, default: "open" },
    reply: { type: String, trim: true, maxlength: 1000, default: "" },
    repliedByName: { type: String },
    repliedAt: { type: Date },
  },
  { timestamps: true }
);

complaintSchema.index({ student: 1, createdAt: -1 });
complaintSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model("Complaint", complaintSchema);
module.exports.STATUSES = STATUSES;