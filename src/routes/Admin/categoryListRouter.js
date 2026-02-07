


const express = require("express");
const router = express.Router();
const categoryController = require("../../controllers/Admin/categoryListController");
const { adminauth } = require("../../middlewares/adminAuth");
const {
  adminPermissionCheck,
} = require("../../middlewares/adminPermissionCheck");

// Create a new category
router.post(
  "/",
  adminauth,
  // adminPermissionCheck(["createCategory"]),
  categoryController.createCategory
);

router.post(
  "/addCategory",
  adminauth,
  // adminPermissionCheck(["createCategory"]),
  categoryController.addCategory
);

router.post(
  "/addsubcategory",
  adminauth,
  // adminPermissionCheck(["createCategory"]),
  categoryController.addSubcategory
);

// Get all categories
router.get("/", categoryController.getCategories);

// Get category by ID
router.get("/:id", categoryController.getCategoryById);

router.get('/parent/:parentCategory', categoryController.getCategoriesByParent);

// Update a category
router.put(
  "/:id",
  adminauth,
  // adminPermissionCheck(["updateCategory"]),
  categoryController.putCategory
);

// Delete a category
router.delete(
  "/:id",
  adminauth,
  // adminPermissionCheck(["deleteCategory"]),
  categoryController.deleteCategory
);

router.post(
  "/upload-bulk",
  adminauth,
  categoryController.uploadBulkCategories
);

module.exports = router;
