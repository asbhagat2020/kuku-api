const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    buyerName: {
      type: String,
    },
    products: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        productName: {
          type: String,
        },
        quantity: {
          type: Number,
          required: true,
          default: 1,
        },
        price: {
          type: Number,
          required: true,
        },
        size: {
          type: String,
          required: false,
        },
        isRental: {
          type: Boolean,
          default: false,
        },
        rentalDurationHours: {
          type: Number,
          required: function () {
            return this.isRental;
          },
        },
        rentalBasePrice: {
          type: Number,
          required: function () {
            return this.isRental;
          },
        },
        rentalOveragePrice: {
          type: Number,
          default: 0,
        },
        offerId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Offer",
          default: null, // Optional, null for non-offer products
        },
      },
    ],
    totalAmount: {
      type: Number,
      required: true,
    },
    depositAmount: {
      type: Number,
      required: function () {
        return this.products.some((p) => p.isRental);
      },
      default: 0,
    },
    depositRefunded: {
      type: Boolean,
      default: false,
    },
    fullRefundedAmount: {
      type: Number,
      default: 0, // Tracks refunded amount for non-rental orders
    },
    isFullRefunded: {
      type: Boolean,
      default: false, // Tracks if non-rental order is fully refunded
    },
    shippingAddress: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Address",
      required: true,
    },
    pickupAgentAssigned: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
    pickupAgentAssignedDate: {
      type: Date,
    },
    pickupProof: [
      {
        type: String,
      },
    ],
    pickupDoneDate: {
      type: Date,
    },
    QualitycheckAssignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
    QualitycheckAssignedDate: {
      type: Date,
    },
    QualitycheckDoneDate: {
      type: Date,
    },
    qualityCheckProof: [
      {
        images: [String],
        desc: String,
        status: {
          type: String,
          enum: ["Completed", "Rejected", "Pending"],
          default: "Pending",
        },
      },
    ],
    CustomerCareAssignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
    CustomerCareAssignedDate: {
      type: Date,
    },
    deliveryAgentAssigned: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
    deliveryAgentAssignedDate: {
      type: Date,
    },
    dropOffProof: [
      {
        type: String,
      },
    ],
    deliveredDate: {
      type: Date,
    },
    orderStatus: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Customer Care",
        "Assigned to Pickup",
        "Assigned to Quality check",
        "Out for delivery",
        "Quality check Done",
        "Packed",
        "Picked",
        "In Transit",
        "In KukuWarehouse",
        "Delivered",
        "Rented Return Scheduled",
        "Rented Return Delivered",
        "Return Picked Up",
        "Returned",
        "Cancelled",
        "Rejected",
        "Pickup Scheduled",
        "Pickup Scheduled For Delivery",
        "Pickup Completed",
        "Pickup Completed from Seller",
        "Pickup Completed from Kuku Warehouse",
        "Not Picked Up",
        "Inscan At Hub",
        "In-Scan at Hub",
        "Out For Delivery",
        "Out for Delivery from Jeebly",
        "Undelivered",
        "On-Hold",
        "Reached At Hub",
        "RTO",
        "RTO Delivered",
        "Order Updated",
        "Rescheduled",
        "QC-Rejected Pickup Scheduled",
        "QC-Rejected Pickup Completed",
        "QC-Rejected RTO",
        "QC-Rejected RTO Delivered",
        "Rejected Return Scheduled",
        "Rejected Pickup Completed",
        "Rejected Out For Delivery",
        "Rejected Return Delivered",
        "Buyer Wanted Return Item",
        "Return In Progress",
        "Return In KukuWarehouse",
        "Return Quality Check Done",
        "Return Delivered to Seller",
        "Return In Transit to Warehouse",
        "Return Out for Delivery to Warehouse",
        "Rented Return In KukuWarehouse",
        "Rented Return Picked Up",
        "Rented Return Out for Delivery to Warehouse",
      ],
      default: "Pending",
    },
    statusUpdatedAt: {
      type: Date,
    },
    orderStatusHistory: [
      {
        status: {
          type: String,
          enum: [
            "Pending",
            "Confirmed",
            "Customer Care",
            "Assigned to Pickup",
            "Assigned to Quality check",
            "Out for delivery",
            "Quality check Done",
            "Packed",
            "Picked",
            "In Transit",
            "In KukuWarehouse",
            "Delivered",
            "Rented Return Scheduled",
            "Return Picked Up",
            "Rented Return Delivered",
            "Returned",
            "Cancelled",
            "Rejected",
            "Pickup Scheduled",
            "Pickup Scheduled For Delivery",
            "Pickup Completed",
            "Pickup Completed from Seller",
            "Pickup Completed from Kuku Warehouse",
            "Not Picked Up",
            "Inscan At Hub",
            "In-Scan at Hub",
            "Out For Delivery",
            "Out for Delivery from Jeebly",
            "Undelivered",
            "On-Hold",
            "Reached At Hub",
            "RTO",
            "RTO Delivered",
            "Order Updated",
            "Rescheduled",
            "QC-Rejected Pickup Scheduled",
            "QC-Rejected Pickup Completed",
            "QC-Rejected RTO",
            "QC-Rejected RTO Delivered",
            "Rejected Return Scheduled",
            "Rejected Pickup Completed",
            "Rejected Out For Delivery",
            "Rejected Return Delivered",
            "Buyer Wanted Return Item",
            "Return In Progress",
            "Return In KukuWarehouse",
            "Return Quality Check Done",
            "Return Delivered to Seller",
            "Return In Transit to Warehouse",
            "Return Out for Delivery to Warehouse",
            "Rented Return In KukuWarehouse",
            "Rented Return Picked Up",
            "Rented Return Out for Delivery to Warehouse",
          ],
          required: true,
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    pickupLocation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PickupAddress",
    },
    dropLocation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Address",
    },
    tentativeDelivery: {
      type: Date,
    },
    paymentMethod: {
      type: String,
      enum: ["Credit Card", "Paypal", "Cash on Delivery"],
      required: true,
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
    },
    invoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
    },
    taxDetails: {
      gst: {
        type: Number,
        default: 0,
      },
      vat: {
        type: Number,
        default: 0,
      },
      otherTaxes: {
        type: Number,
        default: 0,
      },
    },
    discount: {
      type: Number,
      default: 0,
    },
    finalAmount: {
      type: Number,
      required: true,
    },
    PaymentID: {
      type: String,
    },
    co2Saved: {
      type: Number,
      default: 0,
    },
    co2Emitted: {
      type: Number,
      default: 0,
    },
    category: {
      type: String,
    },
    processingDetails: {
      pickupDetails: {
        agentName: {
          type: String,
          default: "", // ye optional
        },
        pickupStatus: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Pickup Completed",
            "Not Picked Up",
            "Reached At Hub",
            "Out For Delivery",
            "Delivered",
            "Inscan At Hub",
            "Undelivered",
            "On-Hold",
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
                "Not Picked Up",
                "Reached At Hub",
                "Out For Delivery",
                "Delivered",
                "Inscan At Hub",
                "Undelivered",
                "On-Hold",
              ],
              required: true,
            },
            timestamp: {
              type: Date,
              default: Date.now,
            },
          },
        ],
        awbNumber: {
          type: String,
          default: "", // Jeebly se aayega
        },
        assignedTeam: {
          type: String,
          default: "", // ye optional
        },
      },
      returnDetails: {
        trackingNumber: {
          type: String,
          default: "",
        },
        returnStatus: {
          type: String,
          enum: [
            "",
            "Return Scheduled",
            "Return Picked Up",
            "Return Delivered",
            "RTO",
            "RTO Delivered",
            "Cancelled",
          ],
          default: "",
        },
        returnStatusHistory: [
          {
            status: {
              type: String,
              enum: [
                "",
                "Return Scheduled",
                "Return Picked Up",
                "Return Delivered",
                "RTO",
                "RTO Delivered",
                "Cancelled",
              ],
              required: true,
            },
            timestamp: {
              type: Date,
              default: Date.now,
            },
          },
        ],
      },
      qcRejectedItemDetail: {
        trackingNumber: { type: String, default: "" },
        rejectedStatus: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Pickup Completed",
            "RTO",
            "RTO Delivered",
          ], // As per your request
          default: "",
        },
        qcRejectedItemDetailHistory: [
          {
            status: {
              type: String,
              enum: [
                "",
                "Pickup Scheduled",
                "Pickup Completed",
                "RTO",
                "RTO Delivered",
              ], // As per your request
              required: true,
            },
            timestamp: { type: Date, default: Date.now },
          },
        ],
      },

      deliveryDetails: {
        provider: {
          type: String,
          default: "",
        },
        deliveryStatus: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Pickup Completed",
            "Inscan At Hub",
            "Out For Delivery",
            "Delivered",
            "Undelivered",
            "On-Hold",
            "Rescheduled",
            "Order Updated",
            "Scheduled For Reverse",
            "RTO",
            "RTO Delivered",
            "Scheduled For Delivery",
          ],
          default: "",
        },
        deliveryStatusHistory: [
          {
            status: {
              type: String,
              enum: [
                "",
                "Pickup Scheduled",
                "Pickup Completed",
                "Inscan At Hub",
                "Out For Delivery",
                "Delivered",
                "Undelivered",
                "On-Hold",
                "Rescheduled",
                "Order Updated",
                "Scheduled For Reverse",
                "RTO",
                "RTO Delivered",
                "Scheduled For Delivery",
              ],
              required: true,
            },
            timestamp: {
              type: Date,
              default: Date.now,
            },
          },
        ],
        trackingNumber: {
          type: String,
          default: "",
        },
        estimatedDelivery: {
          type: String,
          default: "",
        },
        specialInstructions: {
          type: String,
          default: "",
        },
      },
      qualityChecklist: {
        qualityAssessment: {
          itemCondition: {
            type: Boolean,
            default: false,
          },
          Packaging: {
            type: Boolean,
            default: false,
          },
          labeling: {
            type: Boolean,
            default: false,
          },
          documentation: {
            type: Boolean,
            default: false,
          },
          qualityStandard: {
            type: Boolean,
            default: false,
          },
          safetyChecking: {
            type: Boolean,
            default: false,
          },
        },
        qualityResult: {
          type: String,
          enum: ["Pass", "Fail", "Pending"],
          default: null,
        },
        rejectionReason: {
          type: String,
          default: "",
        },
        listingCategory: {
          listing: {
            type: String,
            default: "",
          },
          kukit: {
            type: String,
            default: "",
          },
          giveAway: {
            type: String,
            default: "",
          },
          renting: {
            type: String,
            default: "",
          },
        },
        uploadphotos: {
          type: String,
          default: "",
        },
      },
      customerCare: {
        confirmationStatus: {
          type: String,
          enum: ["", "contacted", "pending"],
          default: "",
        },
        date: {
          type: Date,
        },
        time: {
          type: String,
        },
        location: {
          type: String,
          default: "",
        },
      },
      warehouseAddress: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WarehouseAddress",
        required: false, // Optional until customer care selects it
      },

      buyerReturnDetail: {
        trackingNumber: {
          type: String,
          default: "",
        },
        status: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Pickup Completed",
            "Not Picked Up",
            "Reached At Hub",
            "Out For Delivery",
            "Delivered",
            "Inscan At Hub",
            "Undelivered",
            "On-Hold",
          ],
          default: "",
        },
        statusHistory: [
          {
            status: {
              type: String,
              enum: [
                "",
                "Pickup Scheduled",
                "Pickup Completed",
                "Not Picked Up",
                "Reached At Hub",
                "Out For Delivery",
                "Delivered",
                "Inscan At Hub",
                "Undelivered",
                "On-Hold",
              ],
              required: true,
            },
            timestamp: {
              type: Date,
              default: Date.now,
            },
          },
        ],
        condition: {
          type: String,
          enum: [
            "Sealed product",
            "Ordered by mistake",
            "Defective or damaged",
            "Unsealed but functional",
            "Wrong product received",
            "",
          ],
          default: "",
        },
        reasons: [
          {
            type: String,
            enum: [
              "Unsatisfactory quality",
              "Non-functional product",
              "Changed my mind",
              "Misleading product information",
              "Not delivered",
            ],
          },
        ],
        reimbursement: {
          type: String,
          enum: ["refund"],
          default: "refund", // Fixed to refund
        },
        returnInitiatedAt: {
          type: Date,
        },
        returnCompletedAt: {
          type: Date,
        },
      },
    },
    returnProcessingDetails: {
      // === CUSTOMER CARE ===
      customerCare: {
        assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
        assignedAt: { type: Date },
        notes: { type: String },
        confirmationStatus: {
          type: String,
          enum: ["", "Approve", "Reject"],
          default: "",
        },
      },

      // === PICKUP FROM BUYER (REVERSE) ===
      buyerPickup: {
        trackingNumber: { type: String, default: "" }, // Jeebly AWB
        pickupStatus: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Out for Delivery",
            "Picked Up",
            "In Transit",
            "Delivered to Warehouse",
            "Failed",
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
                "Picked Up",
                "Out for Delivery",
                "In Transit",
                "Delivered to Warehouse",
                "Failed",
              ],
              required: true,
            },
            timestamp: { type: Date, default: Date.now },
            updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
            notes: { type: String },
          },
        ],
        assignedAt: { type: Date },
        pickedUpAt: { type: Date },
        proof: [{ type: String }], // URLs
      },

      // === QUALITY CHECK ===
      qualityCheck: {
        assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
        assignedAt: { type: Date },
        checkedAt: { type: Date },
        qualityResult: {
          type: String,
          enum: ["", "Pass", "Fail"],
          default: "",
        },
        rejectionReason: { type: String, default: "" },
        qualityCheckProof: [
          {
            images: [String],
            desc: { type: String },
            status: { type: String, enum: ["Pass", "Fail"], required: true },
          },
        ],
      },

      // === DELIVERY TO SELLER (FORWARD - QC Fail) ===
      sellerDelivery: {
        trackingNumber: { type: String, default: "" },
        deliveryStatus: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Picked Up",
            "Out for Delivery",
            "In Transit",
            "Delivered to Seller",
            "Failed",
          ],
          default: "",
        },
        deliveryStatusHistory: [
          {
            status: {
              type: String,
              enum: [
                "",
                "Pickup Scheduled",
                "Picked Up",
                "In Transit",
                "Delivered to Seller",
                "Failed",
              ],
              required: true,
            },
            timestamp: { type: Date, default: Date.now },
            updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
            notes: { type: String },
          },
        ],
        assignedAt: { type: Date },
        deliveredAt: { type: Date },
        proof: [{ type: String }],
      },

      // === BUYER RETURN INFO ===
      buyerReturnInfo: {
        condition: {
          type: String,
          enum: [
            "Sealed product",
            "Ordered by mistake",
            "Defective or damaged",
            "Unsealed but functional",
            "Wrong product received",
            "",
          ],
          default: "",
        },
        reasons: [
          {
            type: String,
            enum: [
              "Unsatisfactory quality",
              "Non-functional product",
              "Changed my mind",
              "Misleading product information",
              "Not delivered",
            ],
          },
        ],
        returnInitiatedAt: { type: Date },
        returnCompletedAt: { type: Date },
      },

      // === WAREHOUSE ===
      warehouseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WarehouseAddress",
        required: false,
      },
    },
    RentedReturnProcessingDetails: {
      // === CUSTOMER CARE ===
      customerCare: {
        assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
        assignedAt: { type: Date },
        notes: { type: String },
        confirmationStatus: {
          type: String,
          enum: ["", "Approve", "Reject"],
          default: "",
        },
      },

      // === PICKUP FROM BUYER (REVERSE) ===
      buyerPickup: {
        trackingNumber: { type: String, default: "" }, // Jeebly AWB
        pickupStatus: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Out for Delivery",
            "Picked Up",
            "In Transit",
            "Delivered to Warehouse",
            "Failed",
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
                "Picked Up",
                "Out for Delivery",
                "In Transit",
                "Delivered to Warehouse",
                "Failed",
              ],
              required: true,
            },
            timestamp: { type: Date, default: Date.now },
            updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
            notes: { type: String },
          },
        ],
        assignedAt: { type: Date },
        pickedUpAt: { type: Date },
        proof: [{ type: String }], // URLs
      },

      // === QUALITY CHECK ===
      qualityCheck: {
        assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
        assignedAt: { type: Date },
        checkedAt: { type: Date },
        qualityResult: {
          type: String,
          enum: ["", "Pass", "Fail"],
          default: "",
        },
        rejectionReason: { type: String, default: "" },
        qualityCheckProof: [
          {
            images: [String],
            desc: { type: String },
            status: { type: String, enum: ["Pass", "Fail"], required: true },
          },
        ],
      },

      // === DELIVERY TO SELLER (FORWARD - QC Fail) ===
      sellerDelivery: {
        trackingNumber: { type: String, default: "" },
        deliveryStatus: {
          type: String,
          enum: [
            "",
            "Pickup Scheduled",
            "Picked Up",
            "Out for Delivery",
            "In Transit",
            "Delivered to Seller",
            "Failed",
          ],
          default: "",
        },
        deliveryStatusHistory: [
          {
            status: {
              type: String,
              enum: [
                "",
                "Pickup Scheduled",
                "Picked Up",
                "In Transit",
                "Delivered to Seller",
                "Failed",
              ],
              required: true,
            },
            timestamp: { type: Date, default: Date.now },
            updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
            notes: { type: String },
          },
        ],
        assignedAt: { type: Date },
        deliveredAt: { type: Date },
        proof: [{ type: String }],
      },

      // === WAREHOUSE ===
      warehouseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WarehouseAddress",
        required: false,
      },
    },
    sellerRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    sellerReview: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// module.exports = mongoose.model("Order", orderSchema);
module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);
