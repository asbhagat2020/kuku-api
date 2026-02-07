const mongoose = require("mongoose");

const colorSchema = new mongoose.Schema(
  {
    colorName: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
      required: true,
    }
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Color", colorSchema);