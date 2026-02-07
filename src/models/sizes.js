const mongoose = require("mongoose");

const sizeSchema = new mongoose.Schema(
  {
    sizeName: {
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

module.exports = mongoose.model("Size", sizeSchema);