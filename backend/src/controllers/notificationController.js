const Notification = require("../models/Notification");
const User = require("../models/User");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

// GET /api/notifications — Logged-in user's notifications
const getMyNotifications = asyncHandler(async (req, res) => {
  const { unreadOnly, page = 1, limit = 30 } = req.query;
  const query = { user: req.user._id };
  if (unreadOnly === "true") query.read = false;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));
  const skip = (pageNum - 1) * limitNum;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(query)
      .populate("issue", "trackingId title status category")
      .populate("poll", "question status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Notification.countDocuments(query),
    Notification.countDocuments({ user: req.user._id, read: false })
  ]);

  res.status(200).json({
    success: true,
    data: notifications,
    unreadCount,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1
    }
  });
});

// POST /api/notifications — Admin creates manual notification
const createNotification = asyncHandler(async (req, res) => {
  const { userId, title, message, type = "SYSTEM", issueId = null } = req.body;
  if (!userId || !title || !message) {
    throw new AppError("userId, title, and message are required.", 400);
  }
  const userExists = await User.exists({ _id: userId });
  if (!userExists) throw new AppError("Target user not found.", 404);

  const notification = await Notification.create({
    user: userId,
    issue: issueId || null,
    type,
    title: title.trim(),
    message: message.trim()
  });

  res.status(201).json({
    success: true,
    message: "Notification created.",
    data: notification
  });
});

// PATCH /api/notifications/read-all
const markAllRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user._id, read: false },
    { $set: { read: true } }
  );

  res.status(200).json({
    success: true,
    message: "All notifications marked as read.",
    modifiedCount: result.modifiedCount
  });
});

// PATCH /api/notifications/:id/read
const markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { read: true } },
    { returnDocument: "after" }
  );
  if (!notification) throw new AppError("Notification not found.", 404);

  res.status(200).json({
    success: true,
    data: notification
  });
});

// DELETE /api/notifications/:id
const deleteNotification = asyncHandler(async (req, res) => {
  const query =
    req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, user: req.user._id };

  const deleted = await Notification.findOneAndDelete(query);
  if (!deleted) throw new AppError("Notification not found.", 404);

  res.status(200).json({
    success: true,
    message: "Notification deleted."
  });
});

module.exports = {
  getMyNotifications,
  createNotification,
  markAllRead,
  markRead,
  deleteNotification
};
