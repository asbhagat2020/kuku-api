// const mongoose = require("mongoose");

// const brandSchema = new mongoose.Schema(
//   {
//     brandName: {
//       type: String,
//       required: true,
//       unique: true,
//     },
//     status: {
//       type: String,
//       enum: ["Active", "Inactive"],
//       default: "Active",
//       required: true,
//     }
//   },
//   {
//     timestamps: true,
//   }
// );

// module.exports = mongoose.model("Brand", brandSchema);






const mongoose = require("mongoose");

const brandSchema = new mongoose.Schema(
  {
    brandName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
     
      collate: "en", 
    },
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
      required: true,
    },
  },
  {
    timestamps: true,
   
    collation: { locale: "en", strength: 2 },
  }
);

brandSchema.index({ brandName: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

module.exports = mongoose.model("Brand", brandSchema);