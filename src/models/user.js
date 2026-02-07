const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    verified: {
      type: Boolean,
      default: false,
      required: true,
    },
    anonymous: {
      type: Boolean,
      default: false,
    },
    name: {
      type: String,
    },
    username: { type: String, required: true, unique: true },
    ProfileImg: {
      type: String,
    },
    Gender: {
      type: String,
    },
    role: {
      type: String,
      default: "User",
    },
    avatar: {
      type: String,
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
    },
    otp: {
      type: Number,
    },
    otpExpires: {
      type: Date,
    },
    otpVerified: {
      type: Boolean,
      default: false,
    },
    isProfileComplete: {
      type: Boolean,
      default: false,  // New users start incomplete
    },
    description: {
      type: String,
      trim: true,
    },
    joinedOn: {
      type: Number,
      required: true,
    },
    shippingAddress: [{ type: mongoose.Schema.Types.ObjectId, ref: "Address" }],
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    liked: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    savedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    cart: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    orders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
      },
    ],
    earnings: {
      totalRevenue: {
        type: Number,
        required: true,
        default: 0,
      },
      totalOrders: {
        type: Number,
        required: true,
        default: 0,
      },
      totalProductsSold: {
        type: Number,
        required: true,
        default: 0,
      },
      weeklyEarnings: [
        {
          weekStart: { type: Date, required: true },
          weekEnd: { type: Date, required: true },
          revenue: { type: Number, required: true },
          orders: { type: Number, required: true },
          productsSold: { type: Number, required: true },
        },
      ],
      monthlyEarnings: [
        {
          month: { type: String, required: true },
          revenue: { type: Number, required: true },
          orders: { type: Number, required: true },
          productsSold: { type: Number, required: true },
        },
      ],
      lastUpdated: {
        type: Date,
        default: Date.now,
      },
    },
    token: {
      type: String
    },
    
    likedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    reviews: [
      {
        buyer: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        images: [
          {
            type: String,
            required: false,
          },
        ],
        description: {
          type: String,
          required: true,
        },
        rating: {
          type: Number,
          min: 1,
          max: 5,
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    products: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    co2savings: {
      totalCo2Saved: {
        type: Number,
        default: 0,
      },
      totalCo2Emitted: { type: Number, default: 0 },
      monthlyCo2Savings: [
        {
          monthYear: { type: String, required: true }, // e.g., "July 2025"
          co2Saved: { type: Number, required: true },
          co2Emitted: { type: Number, required: false },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      lastUpdated: {
        type: Date,
        default: Date.now,
      },
    },
    averageSellerRating: { // Added for seller rating
      type: Number,
      default: 0,
    },
  },

  { timestamps: true }
);

// module.exports = mongoose.model("User", userSchema);

module.exports = mongoose.models.User || mongoose.model("User", userSchema);