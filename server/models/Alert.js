const mongoose = require("mongoose");

// One document = one alert delivered to ONE student.
// "Send to all" creates one document per student (sharing a batchId), so each student has their own read status.
const alertSchema = new mongoose.Schema(
  {
    batchId: { type: String, required: true }, // groups the copies of one send
    toAll: { type: Boolean, default: false },
    category: { type: String, enum: ["hostel", "mess"], required: true }, // from the sender's role
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: 1000 },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipientName: { type: String, required: true }, // text copy, for the sender's history
    recipientLoginId: { type: String },
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    sentByName: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

alertSchema.index({ recipient: 1, createdAt: -1 });
alertSchema.index({ sentBy: 1, createdAt: -1 });

module.exports = mongoose.model("Alert", alertSchema);