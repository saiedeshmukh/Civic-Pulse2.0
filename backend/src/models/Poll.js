const mongoose = require("mongoose");

const pollOptionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, "Option text is required"],
      trim: true,
      minlength: [1, "Option text cannot be empty"],
      maxlength: [160, "Option text cannot exceed 160 characters"]
    },
    votes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ]
  },
  { _id: true }
);

const pollSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, "Poll question is required"],
      trim: true,
      minlength: [5, "Poll question must be at least 5 characters"],
      maxlength: [300, "Poll question cannot exceed 300 characters"]
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [800, "Description cannot exceed 800 characters"]
    },
    category: {
      type: String,
      default: "General",
      trim: true
    },
    options: {
      type: [pollOptionSchema],
      validate: {
        validator: (opts) => Array.isArray(opts) && opts.length >= 2 && opts.length <= 8,
        message: "A poll must have between 2 and 8 options"
      }
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["active", "closed"],
      default: "active",
      index: true
    },
    closesAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: "polls"
  }
);

pollSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.models.Poll || mongoose.model("Poll", pollSchema);
