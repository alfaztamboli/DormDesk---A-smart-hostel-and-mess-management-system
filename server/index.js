require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const authRoutes = require("./routes/auth");
const studentRoutes = require("./routes/students");
const attendanceRoutes = require("./routes/attendance");
const noticeRoutes = require("./routes/notices");
const menuRoutes = require("./routes/menu");
const alertRoutes = require("./routes/alerts");
const complaintRoutes = require("./routes/complaints");

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (req, res) =>
  res.json({ status: "DormDesk API running" }),
);
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/complaints", complaintRoutes);
const PORT = process.env.PORT || 5000;
const { PASSWORD_REGEX } = require("./utils/validators");

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error("Missing MONGO_URI or JWT_SECRET in server/.env");
  process.exit(1);
}

if (!PASSWORD_REGEX.test(process.env.DEFAULT_STUDENT_PASSWORD || "")) {
  console.error(
    "Set DEFAULT_STUDENT_PASSWORD in server/.env (8+ characters, with a letter and a number).",
  );
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () =>
      console.log(`Server running on http://localhost:${PORT}`),
    );
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });

module.exports = app;
