const mongoose = require("mongoose");
const {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES
} = require("../constants/issueWorkflow");

const aiMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },
    text: {
      type: String,
      required: true,
      maxlength: 3000
    },
    language: {
      type: String,
      enum: ["en", "hi", "mr"],
      default: "en"
    },
    intent: {
      type: String,
      default: "general"
    },
    provider: {
      type: String,
      default: ""
    },
    trackingId: {
      type: String,
      default: ""
    },
    imageUrl: {
      type: String,
      default: ""
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const complaintDraftSchema = new mongoose.Schema(
  {
    active: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: "",
      trim: true,
      maxlength: 160
    },
    category: {
      type: String,
      enum: ["", ...ISSUE_CATEGORIES],
      default: ""
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: "Medium"
    },
    location: {
      type: String,
      default: "",
      trim: true,
      maxlength: 200
    },
    ward: {
      type: String,
      default: "",
      trim: true,
      maxlength: 80
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null
    },
    departmentName: {
      type: String,
      default: ""
    },
    submissionKey: {
      type: String,
      default: ""
    },
    awaitingConfirmation: {
      type: Boolean,
      default: false
    }
  },
  { _id: false }
);

const aiConversationSchema = new mongoose.Schema(
  {
    sessionKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    languagePreference: {
      type: String,
      enum: ["auto", "en", "hi", "mr"],
      default: "auto"
    },
    lastDetectedLanguage: {
      type: String,
      enum: ["en", "hi", "mr"],
      default: "en"
    },
    complaintDraft: {
      type: complaintDraftSchema,
      default: () => ({})
    },
    messages: {
      type: [aiMessageSchema],
      default: []
    },
    lastActiveAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: "ai_conversations"
  }
);

// Automatically expire inactive conversations after 14 days to keep Atlas bounded
aiConversationSchema.index({ lastActiveAt: 1 }, { expireAfterSeconds: 14 * 24 * 60 * 60 });
aiConversationSchema.index({ user: 1, lastActiveAt: -1 });

// Keep stored message history bounded to latest 30 messages
aiConversationSchema.pre("save", function () {
  if (Array.isArray(this.messages) && this.messages.length > 30) {
    this.messages = this.messages.slice(-30);
  }
  this.lastActiveAt = new Date();
});

module.exports =
  mongoose.models.AiConversation ||
  mongoose.model("AiConversation", aiConversationSchema);
