const express = require("express");
const { 
    getConditions,
    createCondition,
    updateCondition,
    deleteCondition
} = require("../controllers/conditionsController");
const { adminauth } = require("../middlewares/adminAuth");


const router = express.Router();

// // Add a new review
router.post("/addcondition",adminauth,createCondition);

// // Edit an existing review
router.put("/editcondition/:id", adminauth,updateCondition);

// Get all reviews by a user
router.get("/getcondition", getConditions);

// Delete a review
router.delete("/deletecondition/:id", adminauth,deleteCondition);


module.exports = router;
