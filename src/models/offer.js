// const mongoose = require("mongoose");

// // Define the Offer schema
// const offerSchema = new mongoose.Schema(
//   {
//     seller: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     buyer: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     product: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Product",
//       required: true,
//     },
//     offerPrice: {
//       type: Number,
//       required: true,
//     },

//     status: {
//       type: String,
//       enum: ["Accepted", "Rejected", "Pending"],
//       default: "Pending",
//     },
//     statusHistory: [
//       {
//         sellerID: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
//         buyerID: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
//         status: { type: String, default: "Pending" },
//         timestamp: { type: Date, default: Date.now },
//         Amount: {
//           type: Number,
//           required: true,
//         }
//       },
//     ],
//   },
//   {
//     timestamps: true,
//   }
// );

// const Offer = mongoose.model("Offer", offerSchema);

// module.exports = Offer;









const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      validate: {
        validator: async function (value) {
          const product = await mongoose.model("Product").findById(value);
          return product && product.productType === "Listing";
        },
        message: "Offers are only allowed for products with type 'Listing'",
      },
    },
    offerPrice: {
      type: Number,
      required: true,
      validate: {
        validator: async function (value) {
          const product = await mongoose.model("Product").findById(this.product);
          if (!product) return false;
          return value >= product.price * 0.7; // Minimum 70% of listed price
        },
        message: "Offer price must be at least 70% of the listed price",
      },
    },
    status: {
      type: String,
      enum: ["Accepted", "Rejected", "Pending", "Expired", "Sold"],
      default: "Pending",
    },
    offerCount: {
      type: Number,
      default: 1,
      max: [3, "Maximum 3 offers allowed per buyer per listing"],
    },
    statusHistory: [
      {
        sellerID: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        buyerID: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        status: {
          type: String,
          enum: ["Accepted", "Rejected", "Pending", "Expired"],
          default: "Pending",
        },
        offerPrice: {
          type: Number,
          required: true,
        },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    checkoutStatus: {
      type: String,
      enum: ["NotCheckedOut", "PendingCheckout", "CheckedOut", "Sold"],
      default: "NotCheckedOut",
    },
    soldTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure buyer can't make more than 3 offers per product
offerSchema.pre("save", async function (next) {
  if (this.isNew) {
    const existingOffers = await this.model("Offer").countDocuments({
      buyer: this.buyer,
      product: this.product,
    });
    if (existingOffers >= 3) {
      throw new Error("Maximum 3 offers allowed per buyer for this product");
    }
    this.offerCount = existingOffers + 1;
  }
  next();
});

// Indexes for better query performance
offerSchema.index({ buyer: 1, product: 1 });

const Offer = mongoose.model("Offer", offerSchema);
module.exports = Offer;