const mongoose = require("mongoose");
const { ISSUE_CATEGORIES } = require("../constants/issueWorkflow");

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Department name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Department name must be at least 2 characters"],
      maxlength: [100, "Department name cannot exceed 100 characters"]
    },
    code: {
      type: String,
      required: [true, "Department code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, "Department code must be at least 2 characters"],
      maxlength: [16, "Department code cannot exceed 16 characters"]
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"]
    },
    email: {
      type: String,
      default: "",
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      default: "",
      trim: true
    },
    categories: [
      {
        type: String,
        enum: ISSUE_CATEGORIES
      }
    ],
    headUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: "departments"
  }
);

departmentSchema.index({ categories: 1 });
departmentSchema.index({ isActive: 1, name: 1 });

module.exports =
  mongoose.models.Department || mongoose.model("Department", departmentSchema);
