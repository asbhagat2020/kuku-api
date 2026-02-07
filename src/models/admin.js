// const mongoose = require("mongoose");
// const { Schema } = mongoose;

// const employeeSchema = new Schema(
//   {
//     verified: {
//       type: Boolean,
//       enum: [true, false],
//       default: false,
//       required: true,
//     },
//     avatar: {
//       type: String,
//       default: null,
//     },
//     name: {
//       type: String,
//       required: true,
//       trim: true,
//     },
//     email: {
//       type: String,
//       required: true,
//       unique: true,
//       lowercase: true,
//       trim: true,
//     },
//     phone: {
//       type: String,
//     },
//     otp: {
//       type: Number,
//     },
//     otpExpires: {
//       type: Number,
//     },
//     otpVerified: {
//       type: Boolean,
//       default: false,
//     },
//     description: {
//       type: String,
//     },
//     joinedOn: {
//       type: Number,
//       default: Date.now(),
//       required: true,
//     },
//     superAdmin: {
//       type: Boolean,
//       default: false
//     },
//     role: {
//       type: String,
//       enum: [
//         "admin",
//         "pickup_agent",
//         "delivery_agent",
//         "customer_care",
//         "quality_check",
//         "manager",
//       ],
//       default: "admin",
//     },
//     isActive: {
//       type: Boolean,
//       default: true,
//     },
//     hasAccess: {
//       type: Boolean,
//       default: true,
//     },
//     address: {
//       type: String,
//       trim: true,
//     },
//     lastLogin: {
//       type: Number,
//       default: null,
//     },
//     permissions: [
//       {
//         type: String,
//         unique: true
//       }
//     ],
//     dateOfBirth: {
//       type: Number,
//     },
//     gender: {
//       type: String,
//       enum: ["male", "female", "other"],
//     },
//     failedLoginAttempts: {
//       type: Number,
//       default: 0,
//     },
//     lockUntil: {
//       type: Number,
//       default: null,
//     },
//     createdAt: {
//       type: Date,
//       default: Date.now,
//     },
//     updatedAt: {
//       type: Date,
//       default: Date.now,
//     },
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model("Admin", employeeSchema);









const mongoose = require("mongoose");
const { Schema } = mongoose;

const employeeSchema = new Schema(
  {
    verified: {
      type: Boolean,
      enum: [true, false],
      default: false,
      required: true,
    },
    avatar: {
      type: String,
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
    },
    otp: {
      type: Number,
    },
    otpExpires: {
      type: Number,
    },
    otpVerified: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
    },
    joinedOn: {
      type: Number,
      default: Date.now(),
      required: true,
    },
    superAdmin: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: [
        "super_admin",
        "admin",
        "pickup_agent",
        "delivery_agent",
        "customer_care",
        "quality_check",
      ],
      default: "admin",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    hasAccess: {
      type: Boolean,
      default: true,
    },
    address: {
      type: String,
      trim: true,
    },
    lastLogin: {
      type: Number,
      default: null,
    },
    permissions: [
      {
        type: String,
        unique: true,
      },
    ],
    dateOfBirth: {
      type: Number,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Number,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
    fcmToken: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Admin", employeeSchema);