
const mongoose = require("mongoose");

const qualityCheckSchema = new mongoose.Schema(
  {
    teamName: { type: String, required: true },
    memberCount: { type: Number, required: true },
    estimatedTime: { type: String, required: true },
    specialInstructions: { type: String },
    quotedPrice: { type: Number, required: true },
    pickup: { type: mongoose.Schema.Types.ObjectId, ref: "Kukuit", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("QualityCheck", qualityCheckSchema);