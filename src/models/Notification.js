// const mongoose = require("mongoose");

// const notificationSchema = new mongoose.Schema(
//   {
//     recipient: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true
//     },
//     type: {
//       type: String,
//       enum: ["PRODUCT_APPROVED", "PRODUCT_REJECTED", "SYSTEM", "ORDER", "RENTAL"],
//       required: true
//     },
//     title: {
//       type: String,
//       required: true
//     },
//     message: {
//       type: String,
//       required: true
//     },
//     data: {
//       product: {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "Product"
//       },
//       order: {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "Order"
//       },
//       // Additional context data
//       productName: String,
//       productImage: String,
//       approvalReason: String,
//       rejectionReason: String
//     },
//     status: {
//       type: String,
//       enum: ["UNREAD", "READ"],
//       default: "UNREAD"
//     },
  
//     expiresAt: {
//       type: Date,
//       default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
//     },
//     readAt: {
//       type: Date
//     },
//     createdBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Admin"
//     }
//   },
//   {
//     timestamps: true
//   }
// );

// module.exports = mongoose.model("Notification", notificationSchema);











const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    type: {
      type: String,
      enum: ["PRODUCT_PENDING", "PRODUCT_APPROVED", "PRODUCT_REJECTED", "SYSTEM", "ORDER", "RENTAL"],
      required: true
    },
    title: {
      type: String,
      required: true
    },
    message: {
      type: String,
      required: true
    },
    data: {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product"
      },
      order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order"
      },
      // Additional context data
      productName: String,
      productImage: String,
      approvalReason: String,
      rejectionReason: String
    },
    status: {
      type: String,
      enum: ["UNREAD", "READ"],
      default: "UNREAD"
    },
  
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
    },
    readAt: {
      type: Date
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin"
    }
    
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Notification", notificationSchema);





