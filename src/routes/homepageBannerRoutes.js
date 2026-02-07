const express = require("express");
const { 
    getBanner,
    addBanner,
    editBanner,
    deleteBanner
} = require("../controllers/homepagebannerController");
const { adminauth } = require("../middlewares/adminAuth");
const { auth } = require("../middlewares/auth");

const router = express.Router();

// // Add a new review
router.post("/addhomepagebanner",adminauth,addBanner);

// // Edit an existing review
router.put("/edithomepagebanner/:id", adminauth,editBanner);

// Get all reviews by a user
router.get("/gethomepagebanner", getBanner);

// Delete a review
router.delete("/deletehomepagebanner/:id", adminauth,deleteBanner);


module.exports = router;
