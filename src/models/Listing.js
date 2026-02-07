const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    approved: {
      type: Boolean,
      enum: [true, false],
      default: false,
    },
    listingType: {
      type: String,
      enum: ["Listing", "Giveaway", "Kukit Purchase"],
      default: "Listing",
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    updatedAt: {
      type: Number,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Listing", listingSchema);
