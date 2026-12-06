const express = require("express");
const MessMenu = require("../models/MessMenu");
const { DAYS } = MessMenu;
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const MEALS = ["breakfast", "lunch", "snacks", "dinner"];

// GET /api/menu  -> any logged-in user. Always returns all 7 days in order, blank where nothing is saved.
router.get("/", async (req, res) => {
  try {
    const saved = await MessMenu.find({});
    const byDay = Object.fromEntries(saved.map((d) => [d.day, d]));
    const days = DAYS.map((day) => ({
      day,
      breakfast: byDay[day]?.breakfast || "",
      lunch: byDay[day]?.lunch || "",
      snacks: byDay[day]?.snacks || "",
      dinner: byDay[day]?.dinner || "",
    }));
    res.json({ days });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// PUT /api/menu  -> mess admin only. Body: { days: [{ day, breakfast, lunch, snacks, dinner }, ...] }
router.put("/", requireRole("mess_admin"), async (req, res) => {
  try {
    const { days } = req.body;
    if (!Array.isArray(days) || days.length === 0 || days.length > 7) {
      return res.status(400).json({ message: "Send the menu for the days you want to save." });
    }

    const seen = new Set();
    for (const d of days) {
      if (!d || !DAYS.includes(d.day) || seen.has(d.day)) {
        return res.status(400).json({ message: "Each day must be a valid weekday, listed once." });
      }
      seen.add(d.day);
      for (const m of MEALS) {
        const v = d[m] === undefined ? "" : d[m];
        if (typeof v !== "string" || v.trim().length > 200) {
          return res.status(400).json({ message: "Each meal can be at most 200 characters." });
        }
      }
    }

    await MessMenu.bulkWrite(
      days.map((d) => ({
        updateOne: {
          filter: { day: d.day },
          update: {
            $set: {
              breakfast: (d.breakfast || "").trim(),
              lunch: (d.lunch || "").trim(),
              snacks: (d.snacks || "").trim(),
              dinner: (d.dinner || "").trim(),
              updatedBy: req.user._id,
            },
          },
          upsert: true,
        },
      }))
    );

    res.json({ message: "Weekly menu saved." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;