const express = require("express");
const Issue = require("../models/Issue");
const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// GET /api/admin/analytics
router.get("/analytics", protect, adminOnly, async (req, res) => {
  try {
    const totalReports = await Issue.countDocuments();
    const resolved = await Issue.countDocuments({ status: "Resolved" });
    const pending = await Issue.countDocuments({ status: { $ne: "Resolved" } });
    const totalUsers = await User.countDocuments();

    const categories = await Issue.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      totalReports,
      resolved,
      pending,
      totalUsers,
      categories
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/admin/issues
router.get("/issues", protect, adminOnly, async (req, res) => {
  try {
    const issues = await Issue.find()
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 });

    res.json(issues);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/admin/users
router.get("/users", protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/admin/issues/:id (Delete spam report)
router.delete("/issues/:id", protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Issue.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Issue not found" });
    }
    res.json({ message: "Issue report deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;