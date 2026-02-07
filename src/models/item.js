// const mongoose = require("mongoose");

// const itemSchema = new mongoose.Schema(
//   {
//     name: {
//       type: String,
//       required: true,
//     },
//     condition: {
//       type: String,
//       required: true,
//     },
//     description: {
//       type: String,
//       required: true,
//     },
//     price: {
//       type: Number,
//       required: true,
//     },
//     status: {
//       type: String,
//       enum: ["pending", "approved", "rejected"],
//       default: "pending",
//     },
//     pickup: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Kukuit",
//       required: true,
//     },
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model("Item", itemSchema);










const mongoose = require("mongoose");

const generateBarcode = () => {
  return 'KUKU-' + Math.random().toString(36).substr(2, 9).toUpperCase();
};

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    condition: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "sold"],
      default: "pending",
    },
    service: {
      type: String,
      enum: ["Ku-Kit Listing", "Giveaway"],
      default: "Ku-Kit Listing",
    },
    rejectionReason: { type: String },
    pickup: { type: mongoose.Schema.Types.ObjectId, ref: "Kukuit", required: true },
    barcode: { type: String, required: true, default: generateBarcode },
    shippingBarcode: { type: String, default: generateBarcode },
    photoUrls: [{ type: String }],
    storageLocation: { type: String },
    commission: { type: Number, default: 0.2 }, // 20% commission
    netEarning: { type: Number }, // Seller's earning after commission
  },
  { timestamps: true }
);

module.exports = mongoose.model("Item", itemSchema);