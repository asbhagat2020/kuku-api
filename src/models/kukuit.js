// const mongoose = require("mongoose");
// const { v4: uuidv4 } = require("uuid");

// const kukuitSchema = new mongoose.Schema(
//   {
//     numberOfItems: {
//       type: Number,
//       required: true,
//       min: [5, "Minimum of 5 items required"],
//     },
//     pickupDate: {
//       type: Date,
//       required: true,
//     },
//     pickupTime: {
//       type: String,
//       required: true,
//     },
//     pickupLocation: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "PickupAddress",
//       required: true,
//     },
//     status: {
//       type: String,
//       enum: ["pending", "confirmed", "completed", "cancelled", "pending_approval"],
//       default: "pending",
//     },
//     seller: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     qualityCheck: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "QualityCheck",
//     },
//     products: [
//       {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "Product",
//       },
//     ],
//     barcode: {
//       type: String,
//       unique: true,
//       default: () => uuidv4(),
//     },
//     commission: {
//       type: Number,
//       required: true,
//       default: 0, // Will be calculated based on items
//     },
//     returnUnsoldItem: {
//       type: Boolean,
//       default: false,
//     },
//   },
//   { timestamps: true }
// );
// module.exports = mongoose.model("Kukuit", kukuitSchema);

// const mongoose = require("mongoose");
// const { v4: uuidv4 } = require("uuid");

// const kukuitSchema = new mongoose.Schema(
//   {
//     numberOfItems: {
//       type: Number,
//       required: true,
//       min: [5, "Minimum of 5 items required"],
//     },
//     pickupDate: {
//       type: Date,
//       required: true,
//     },
//     pickupTime: {
//       type: String,
//       required: true,
//     },
//     pickupLocation: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "PickupAddress",
//       required: true,
//     },
//     status: {
//       type: String,
//       enum: ["pending", "confirmed", "completed", "cancelled", "pending_approval", "approved", "rejected", "in_quality"],
//       default: "pending",
//     },
//     seller: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     qualityCheck: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "QualityCheck",
//     },
//     products: [
//       {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "Product",
//       },
//     ],
//     barcode: {
//       type: String,
//       unique: true,
//       default: () => uuidv4(),
//     },
//     commission: {
//       type: Number,
//       required: true,
//       default: 0, // Will be calculated based on items
//     },
//     returnUnsoldItem: {
//       type: Boolean,
//       default: false,
//     },
//     kukuitProcessingDetails: {
//       customerCare: {
//         confirmationStatus: {
//           type: String,
//           enum: ["", "approved", "rejected", "pending"],
//           default: "pending",
//         },
//         assignedTo: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: "Admin",
//         },
//         assignedDate: {
//           type: Date,
//         },
//         rejectionReason: {
//           type: String,
//           default: "",
//         },
//       },
//       pickupDetails: {
//         // agentName: {
//         //   type: String,
//         //   default: "",
//         // },
//         awbNumber: {
//           type: String,
//           default: "", // Jeebly se aayega
//         },
//         pickupStatus: {
//           type: String,
//           enum: ["", "scheduled", "picked_up", "delivered_to_warehouse"],
//           default: "",
//         },
//         pickupStatusHistory: [
//           {
//             status: {
//               type: String,
//               enum: ["", "scheduled", "picked_up", "delivered_to_warehouse"],
//               required: true,
//             },
//             timestamp: {
//               type: Date,
//               default: Date.now,
//             },
//           },
//         ],
//         assignedTeam: {
//           type: String,
//           default: "",
//         },
//       },
//       qualityDetails: {
//         qualityStatus: {
//           type: String,
//           enum: ["", "in_progress", "completed"],
//           default: "",
//         },
//         qualityStatusHistory: [
//           {
//             status: {
//               type: String,
//               enum: ["", "in_progress", "completed"],
//               required: true,
//             },
//             timestamp: {
//               type: Date,
//               default: Date.now,
//             },
//           },
//         ],
//         assignedTo: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: "Admin",
//         },
//         assignedDate: {
//           type: Date,
//         },
//         listingSummary: {
//           totalListed: {
//             type: Number,
//             default: 0,
//           },
//           totalGiveaway: {
//             type: Number,
//             default: 0,
//           },
//         },
//       },
//     },
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model("Kukuit", kukuitSchema);






const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

const kukuitSchema = new mongoose.Schema(
  {
    numberOfItems: {
      type: Number,
      required: true,
      min: [5, "Minimum of 5 items required"],
    },
    pickupDate: {
      type: Date,
      required: true,
    },
    pickupTime: {
      type: String,
      required: true,
    },
    pickupLocation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PickupAddress",
      required: true,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "completed",
        "cancelled",
        "pending_approval",
        "approved",
        "rejected",
        "in_quality",
        "Assigned to Pickup",
        "Pickup Completed from Seller",
        "Reached At Hub",
        "In KukuWarehouse",
        "Out for Delivery",
        "QC-Rejected Pickup Scheduled",
        "QC-Rejected Pickup Completed",
        "QC-Rejected RTO",
        "QC-Rejected RTO Delivered",
      ],
      default: "pending",
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    qualityCheck: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QualityCheck",
    },
    products: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    barcode: {
      type: String,
      unique: true,
      default: () => uuidv4(),
    },
    commission: {
      type: Number,
      required: true,
      default: 0,
    },
    returnUnsoldItem: {
      type: Boolean,
      default: false,
    },
    kukuitProcessingDetails: {
      customerCare: {
        confirmationStatus: {
          type: String,
          enum: ["", "approved", "rejected", "pending"],
          default: "pending",
          // required: true,
        },
        assignedTo: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Admin",
        },
        assignedDate: {
          type: Date,
        },
        date: { type: String, default: "" },
        time: { type: String, default: "" },
        rejectionReason: {
          type: String,
          default: "",
        },
        confirmationStatusHistory: [
          {
            status: {
              type: String,
              enum: ["", "approved", "rejected", "pending"],
              required: true,
            },
            timestamp: {
              type: Date,
              default: Date.now,
              required: true,
            },
          },
        ],
      },
      pickupDetails: {
        awbNumber: {
          type: String,
          default: "",
        },
        pickupStatus: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Pickup Completed",
            "Reached At Hub",
            "Out for Delivery",
            "Delivered",
          ],
          default: "",
        },
        pickupStatusHistory: [
          {
            status: {
              type: String,
              enum: [
                "",
                "Pickup Scheduled",
                "Pickup Completed",
                "Reached At Hub",
                "Out for Delivery",
                "Delivered",
              ],
              required: true,
            },
            timestamp: {
              type: Date,
              default: Date.now,
              required: true,
            },
          },
        ],
        assignedTeam: {
          type: String,
          default: "",
        },
      },
      qualityDetails: {
        qualityStatus: {
          type: String,
          enum: ["", "in_progress", "completed"],
          default: "",
        },
        qualityStatusHistory: [
          {
            status: {
              type: String,
              enum: ["", "in_progress", "completed"],
              required: true,
            },
            timestamp: {
              type: Date,
              default: Date.now,
              required: true,
            },
          },
        ],
        assignedTo: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Admin",
        },
        assignedDate: {
          type: Date,
        },
        listingSummary: {
          totalListed: {
            type: Number,
            default: 0,
          },
          totalGiveaway: {
            type: Number,
            default: 0,
          },
        },
      },
      qcRejectedItemDetail: {
        trackingNumber: {
          type: String,
          default: "",
        },
        rejectedStatus: {
          type: String,
          enum: [
            "",
            "scheduled",
            "picked_up",
            "delivered",
            "RTO",
            "RTO Delivered",
          ],
          default: "",
        },
        qcRejectedItemDetailHistory: [
          {
            status: {
              type: String,
              enum: [
                "",
                "scheduled",
                "picked_up",
                "delivered",
                "RTO",
                "RTO Delivered",
              ],
              required: true,
            },
            timestamp: {
              type: Date,
              default: Date.now,
              required: true,
            },
          },
        ],
      },
      warehouseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Warehouse",
        required: function () {
          return this.customerCare?.confirmationStatus === "approved";
        },
      },
    },
    kukuitStatusHistory: [
      {
        status: {
          type: String,
          required: true,
        },
        timestamp: {
          type: Date,
          default: Date.now,
          required: true,
        },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Kukuit", kukuitSchema);
