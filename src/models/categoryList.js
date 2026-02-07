const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
  categoryName: {
    type: String,
    required: true,
    trim: true,
  },
  image: { type: String},
  subCategories: [
    {
      subCategoryName: {
        type: String,
        required: true,
      },
      status: {
        type: String,
        enum: ["active", "inactive"],
        default: "active",
      },
    },
  ],
  status: {
    type: String,
    enum: ["active", "inactive"],
    default: "active",
  },
});

const parentCategorySchema = new mongoose.Schema({
  parentCategory: {
    type: String,
    required: true,
    trim: true,
    enum: ["Men", "Women", "Kid"],
    unique: true,
  },
  categories: [categorySchema],
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Category", parentCategorySchema);
