const mongoose = require("mongoose");

const conditionSchema = new mongoose.Schema(
  {
    conditionName: {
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

module.exports = mongoose.model("Condition", conditionSchema);