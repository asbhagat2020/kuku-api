const mongoose = require("mongoose");

// Define the Permission schema
const permissionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
  },
  {
    timestamps: true, 
  }
);

const Permission = mongoose.model("Permission", permissionSchema);

module.exports = Permission;
