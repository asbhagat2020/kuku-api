const mongoose = require("mongoose");

const generateBarcode = () => {
  return "KUKU-" + Math.random().toString(36).substr(2, 9).toUpperCase();
};

const productSchema = new mongoose.Schema(
  {
    approval: {
      status: {
        type: String,
        enum: ["Accepted", "Rejected", "Pending", "Sold"],
        default: "Pending",
      },
      reason: {
        type: String,
      },
      updatedAt: {
        type: Date,
      },
    },
    productType: {
      type: String,
      enum: ["Listing", "Giveaway", "Kukit Purchase", "Rental"],
      default: "Listing",
    },
    condition: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Condition",
    },
    name: {
      type: String,
    },
    size: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Size",
    },
    openToRent: {
      type: String,
      enum: ["Yes", "No"],
      default: "No",
    },
    usage: { type: String },
    damages: { type: String },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
    pickupAddress: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PickupAddress",
      required: function () {
        return this.productType === "Listing" || this.productType === "Rental";
      },
    },
    pickup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Kukuit",
      required: function () {
        return this.productType === "Kukit" || this.productType === "Rental";
      },
    },
    color: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Color",
    },
    category: {
      parentCategory: {
        type: String,
        enum: ["Men", "Women", "Kid"],
      },
      categoryName: {
        type: String,
      },
      subCategoryName: {
        type: String,
      },
    },
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
    },
    description: {
      type: String,
    },
    price: {
      type: Number,
      required: true,
      validate: {
        validator: function (value) {
          return this.openToRent !== "Yes" || value > 500;
        },
        message: "Price must be above 500 AED for rental products",
      },
    },
    minimumOfferPercentage: {
      type: Number,
      default: function () {
        return this.productType === "Listing" ? 0.7 : 0;
      },
      min: [0, "Minimum offer percentage cannot be negative"],
      max: [1, "Minimum offer percentage cannot exceed 100%"],
    },
    offers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Offer",
      },
    ],
    soldTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    images: [
      {
        type: String,
      },
    ],
    pricePerDay: {
      type: Number,
      required: function () {
        return this.openToRent === "Yes";
      },
      validate: {
        validator: function (value) {
          return this.openToRent !== "Yes" || (value && value > 0);
        },
        message:
          "A valid daily rental price is required when item is available for rent",
      },
    },
   
    deposit: {
      type: Number,
      required: function () {
        return this.openToRent === "Yes";
      },
      default: function () {
        return this.openToRent === "Yes" ? Math.round(this.price * 0.2) : 0;
      },
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WarehouseAddress", 
    },
    orders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
      },
    ],
    rent: [
      {
        rentedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        startDate: {
          type: Date,
        },
        endDate: {
          type: Date,
        },
        status: {
          type: String,
          enum: ["Active", "Completed", "Cancelled"],
          default: "Active",
        },
        order: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Order",
        },
      },
    ],
    onSale: {
      type: Boolean,
      default: false,
    },
    discountPercentage: {
      type: Number,
      default: 0,
    },
    isTopBrand: {
      type: Boolean,
      default: false,
    },
    coupon: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Coupon",
      },
    ],
    likesCount: { type: Number, default: 0 },
    barcode: {
      type: String,
      required: function () {
        return this.productType === "Kukit" || this.productType === "Rental";
      },
      default: generateBarcode,
    },
    shippingBarcode: {
      type: String,
      required: function () {
        return this.productType === "Kukit" || this.productType === "Rental";
      },
      default: generateBarcode,
    },
    storageLocation: {
      type: String,
      required: function () {
        return this.productType === "Kukit" || this.productType === "Rental";
      },
    },
    commission: {
      type: Number,
      default: 0.2,
      required: function () {
        return this.productType === "Kukit" || this.productType === "Rental";
      },
    },
    netEarning: {
      type: Number,
      required: function () {
        return this.productType === "Kukit" || this.productType === "Rental";
      },
    },
    reviews: [
      {
        buyer: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        rating: { type: Number, min: 1, max: 5, required: true },
        description: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    averageRating: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.post("save", async function (doc) {
  if (this.reviews.length > 0) {
    const avgRating =
      this.reviews.reduce((sum, review) => sum + review.rating, 0) /
      this.reviews.length;
    if (this.averageRating !== Number(avgRating.toFixed(1))) {
      await this.model("Product").updateOne(
        { _id: this._id },
        { $set: { averageRating: Number(avgRating.toFixed(1)) } },
        { session: this.$session() }
      );
    }
  } else {
    await this.model("Product").updateOne(
      { _id: this._id },
      { $set: { averageRating: 0 } },
      { session: this.$session() }
    );
  }
});

productSchema.index({ seller: 1, approval: 1 });

// const Product = mongoose.model("Product", productSchema);
// module.exports = Product;

module.exports = mongoose.models.Product || mongoose.model("Product", productSchema);