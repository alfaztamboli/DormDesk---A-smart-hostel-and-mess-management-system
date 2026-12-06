const express = require("express");
const Notice = require("../models/Notice");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth); // everything here needs a login

// Which category each admin role owns.
const CATEGORY_OF = { hostel_admin: "hostel", mess_admin: "mess" };

// Checks the title and message. Returns an error text, or null if all is fine.
function checkNotice({ title, body }) {
  if (typeof title !== "string" || title.trim().length < 3 || title.trim().length > 120) {
    return "Title must be 3 to 120 characters.";
  }
  if (typeof body !== "string" || body.trim().length < 1 || body.trim().length > 3000) {
    return "Message must be 1 to 3000 characters.";
  }
  return null;
}

// What the browser receives. "mine" tells the page whether to show Edit and Delete.
const shape = (n, userId) => ({
  _id: n._id,
  category: n.category,
  title: n.title,
  body: n.body,
  postedByName: n.postedByName,
  createdAt: n.createdAt,
  edited: new Date(n.updatedAt) - new Date(n.createdAt) > 1000, // changed after posting
  mine: String(n.createdBy) === String(userId),
});

// GET /api/notices  -> everyone. Admins only get their own category; students get both.
router.get("/", async (req, res) => {
  try {
    const query = {};
    if (CATEGORY_OF[req.user.role]) {
      query.category = CATEGORY_OF[req.user.role]; // forced, so ?category= cannot widen it
    } else if (["hostel", "mess"].includes(req.query.category)) {
      query.category = req.query.category;
    }

    const notices = await Notice.find(query).sort({ createdAt: -1 }).limit(200);
    res.json({ notices: notices.map((n) => shape(n, req.user._id)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// POST /api/notices  -> hostel admin or mess admin
router.post("/", requireRole("hostel_admin", "mess_admin"), async (req, res) => {
  try {
    const problem = checkNotice(req.body);
    if (problem) return res.status(400).json({ message: problem });

    const notice = await Notice.create({
      category: CATEGORY_OF[req.user.role],
      title: req.body.title.trim(),
      body: req.body.body.trim(),
      createdBy: req.user._id,
      postedByName: req.user.name,
    });
    res.status(201).json({ notice: shape(notice, req.user._id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// Finds the notice and makes sure the logged-in admin wrote it. Sends the error itself and returns null if not.
async function findOwn(req, res) {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    res.status(404).json({ message: "Notice not found." });
    return null;
  }
  if (String(notice.createdBy) !== String(req.user._id)) {
    res.status(403).json({ message: "You can only change notices you posted." });
    return null;
  }
  return notice;
}

// PUT /api/notices/:id  -> the author edits title and message (the category can never change)
router.put("/:id", requireRole("hostel_admin", "mess_admin"), async (req, res) => {
  try {
    const problem = checkNotice(req.body);
    if (problem) return res.status(400).json({ message: problem });

    const notice = await findOwn(req, res);
    if (!notice) return;

    notice.title = req.body.title.trim();
    notice.body = req.body.body.trim();
    await notice.save();
    res.json({ notice: shape(notice, req.user._id) });
  } catch (err) {
    if (err.name === "CastError") return res.status(400).json({ message: "Invalid notice." });
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// DELETE /api/notices/:id  -> the author deletes it
router.delete("/:id", requireRole("hostel_admin", "mess_admin"), async (req, res) => {
  try {
    const notice = await findOwn(req, res);
    if (!notice) return;

    await notice.deleteOne();
    res.json({ message: "Notice deleted." });
  } catch (err) {
    if (err.name === "CastError") return res.status(400).json({ message: "Invalid notice." });
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;