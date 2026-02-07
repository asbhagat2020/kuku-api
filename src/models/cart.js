const mongoose = require("mongoose");

const CartSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
  },
  products: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
      name: {
        type: String,
      },
      size: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Size",
      },
      price: {
        type: Number,
        required: true,
      },
      offerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Offer",
        default: null, // Null if not an offer-based product
      },
      offerPrice: {
        type: Number,
        default: null, // Offer price if applicable
      },
      condition: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Condition",
      },
      description: {
        type: String,
      },
      image: {
        type: String,
        required: true,
      },
      qty: {
        type: Number,
        required: true,
        default: 1,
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
      subtotal: {
        type: Number,
        required: true,
        default: function () {
          return this.qty * this.price;
        },
      },
    },
  ],
  total: {
    type: Number,
    default: 0,
  },
});

const CartModel = mongoose.model("cart", CartSchema);

module.exports = CartModel;
