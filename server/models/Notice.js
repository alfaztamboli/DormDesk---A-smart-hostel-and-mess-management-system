const mongoose = require("mongoose");

const noticeSchema = new mongoose.Schema(
  {
    // Set by the server from the poster's role. It is never taken from the browser.
    category: { type: String, enum: ["hostel", "mess"], required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: 3000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    postedByName: { type: String, required: true }, // saved as text so students can see who posted
  },
  { timestamps: true }
);

noticeSchema.index({ createdAt: -1 });
noticeSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model("Notice", noticeSchema);