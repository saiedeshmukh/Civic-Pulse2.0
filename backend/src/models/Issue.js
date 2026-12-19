const mongoose = require("mongoose");
const {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES
} = require("../constants/issueWorkflow");

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      required: true
    },
    note: {
      type: String,
      default: "",
      trim: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [160, "Title cannot exceed 160 characters"]
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: ISSUE_CATEGORIES,
      index: true
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [2000, "Description cannot exceed 2000 characters"]
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      maxlength: [200, "Location cannot exceed 200 characters"]
    },
    ward: {
      type: String,
      default: "",
      trim: true,
      index: true
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: "Medium",
      index: true
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      default: "Pending",
      index: true
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    assignedDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null,
      index: true
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    supporters: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    upvotes: {
      type: Number,
      default: 0,
      min: 0
    },
    resolutionNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: [1000, "Resolution note cannot exceed 1000 characters"]
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    },
    submissionKey: {
      type: String,
      default: null,
      trim: true
    }
  },
  {
    timestamps: true,
    collection: "issues"
  }
);

issueSchema.index({ status: 1, category: 1, createdAt: -1 });
issueSchema.index({ assignedDepartment: 1, status: 1, createdAt: -1 });
issueSchema.index({ reportedBy: 1, createdAt: -1 });
issueSchema.index(
  { submissionKey: 1 },
  { unique: true, sparse: true, partialFilterExpression: { submissionKey: { $type: "string" } } }
);
issueSchema.index({
  title: "text",
  description: "text",
  location: "text",
  trackingId: "text"
});

// Mongoose 9 synchronous pre-save hook (no `next` callback)
issueSchema.pre("save", function () {
  if (Array.isArray(this.supporters)) {
    this.upvotes = this.supporters.length;
  }
  if (this.status === "Resolved" && !this.resolvedAt) {
    this.resolvedAt = new Date();
  }
});

module.exports = mongoose.models.Issue || mongoose.model("Issue", issueSchema);
