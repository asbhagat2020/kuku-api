const express = require("express");
const { 
    getBrands,
    createBrand,
    updateBrand,
    deleteBrand,
    uploadBulkBrands,
} = require("../controllers/brandsController");
const { adminauth } = require("../middlewares/adminAuth");


const router = express.Router();

// // Add a new review
router.post("/addbrand",adminauth,createBrand);

// // Edit an existing review
router.put("/editbrand/:id", adminauth,updateBrand);

// Get all reviews by a user
router.get("/getbrand", getBrands);

// Delete a review
router.delete("/deletebrand/:id", adminauth,deleteBrand);

// brandRoutes.js
router.post("/upload-bulk", adminauth,uploadBulkBrands);


module.exports = router;
