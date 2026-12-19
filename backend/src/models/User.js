const mongoose = require("mongoose");
const { USER_ROLES } = require("../constants/issueWorkflow");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"]
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"]
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "citizen",
      index: true
    },
    ward: {
      type: String,
      default: "",
      trim: true,
      maxlength: [80, "Ward cannot exceed 80 characters"]
    },
    location: {
      type: String,
      default: "",
      trim: true,
      maxlength: [160, "Location cannot exceed 160 characters"]
    },
    phone: {
      type: String,
      default: "",
      trim: true,
      maxlength: [24, "Phone cannot exceed 24 characters"]
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: "users"
  }
);

userSchema.index({ role: 1, department: 1 });
userSchema.index({ name: "text", email: "text", ward: "text" });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
