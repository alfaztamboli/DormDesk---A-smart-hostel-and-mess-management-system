const mongoose = require("mongoose");

// One document per day of the week. The menu repeats every week until the mess admin changes it.
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const meal = { type: String, trim: true, maxlength: 200, default: "" };

const messMenuSchema = new mongoose.Schema(
  {
    day: { type: String, enum: DAYS, required: true, unique: true },
    breakfast: meal,
    lunch: meal,
    snacks: meal,
    dinner: meal,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MessMenu", messMenuSchema);
module.exports.DAYS = DAYS;