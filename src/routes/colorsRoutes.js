const express = require("express");
const { 
    getColors,
    addColor,
    editColor,
    deleteColor,
    uploadBulkColors
} = require("../controllers/colorsController");
const { adminauth } = require("../middlewares/adminAuth");


const router = express.Router();

// // Add a new review
router.post("/addcolor",adminauth,addColor);

// // Edit an existing review
router.put("/editcolor/:id", adminauth,editColor);

// Get all reviews by a user
router.get("/getcolor", getColors);

// Delete a review
router.delete("/deletecolor/:id", adminauth,deleteColor);

router.post("/upload-bulk", adminauth, uploadBulkColors);


module.exports = router;
