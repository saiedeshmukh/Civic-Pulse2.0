const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Issue",
      default: null,
      index: true
    },
    poll: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Poll",
      default: null
    },
    type: {
      type: String,
      enum: [
        "ISSUE_CREATED",
        "ISSUE_ASSIGNED",
        "STATUS_UPDATED",
        "ISSUE_RESOLVED",
        "POLL_CREATED",
        "SYSTEM"
      ],
      default: "SYSTEM"
    },
    title: {
      type: String,
      required: [true, "Notification title is required"],
      trim: true,
      maxlength: [160, "Title cannot exceed 160 characters"]
    },
    message: {
      type: String,
      required: [true, "Notification message is required"],
      trim: true,
      maxlength: [600, "Message cannot exceed 600 characters"]
    },
    read: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true,
    collection: "notifications"
  }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

module.exports =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);
