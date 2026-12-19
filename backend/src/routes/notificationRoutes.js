const express = require("express");
const {
  getMyNotifications,
  createNotification,
  markAllRead,
  markRead,
  deleteNotification
} = require("../controllers/notificationController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/", getMyNotifications);
router.post("/", authorize("admin"), createNotification);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", markRead);
router.delete("/:id", deleteNotification);

module.exports = router;
