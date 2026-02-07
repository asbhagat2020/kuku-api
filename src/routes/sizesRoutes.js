const express = require("express");
const { 
    getSizes,
    createSize,
    updateSize,
    deleteSize,
    uploadBulkSizes
} = require("../controllers/sizesController");
const { adminauth } = require("../middlewares/adminAuth");


const router = express.Router();

// // Add a new review
router.post("/addsize",adminauth,createSize);

// // Edit an existing review
router.put("/editsize/:id", adminauth,updateSize);

// Get all reviews by a user
router.get("/getSizes", getSizes);

// Delete a review
router.delete("/deletesize/:id", adminauth,deleteSize);

router.post("/upload-bulk", adminauth, uploadBulkSizes);


module.exports = router;
