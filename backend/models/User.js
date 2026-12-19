const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      unique: true
    },

    password: {
      type: String,
      required: true
    },

    ward: {
      type: String,
      default: ""
    },

    location: {
      type: String,
      default: ""
    },

    role: {
      type: String,
      enum: ["citizen", "admin"],
      default: "citizen"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);