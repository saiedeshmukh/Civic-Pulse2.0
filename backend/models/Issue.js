const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      unique: true,
      index: true
    },

    complaintId: {
      type: String,
      index: true
    },

    title: {
      type: String,
      required: true
    },

    category: {
      type: String,
      required: true
    },

    description: {
      type: String,
      required: true
    },

    location: {
      type: String,
      required: true
    },

    ward: {
      type: String,
      default: ""
    },

    image: {
      type: String,
      default: ""
    },

    imageUrl: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Under Review",
        "Assigned",
        "In Progress",
        "Resolved",
        "Rejected"
      ],
      default: "Pending"
    },

    department: {
      type: String,
      default: ""
    },

    upvotes: {
      type: Number,
      default: 0
    },

    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    supporters: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ]
  },
  {
    timestamps: true
  }
);

issueSchema.pre("save", function () {
  if (!this.trackingId) {
    const number = Math.floor(1000 + Math.random() * 9000);
    this.trackingId = `CP${number}`;
  }

  if (!this.complaintId) {
    this.complaintId = this.trackingId;
  }

  if (!this.imageUrl && this.image) {
    this.imageUrl = this.image;
  } else if (!this.image && this.imageUrl) {
    this.image = this.imageUrl;
  }

  if (this.supporters && this.supporters.length > 0) {
    this.upvotes = this.supporters.length;
  }
});

module.exports =
  mongoose.models.Issue || mongoose.model("Issue", issueSchema);