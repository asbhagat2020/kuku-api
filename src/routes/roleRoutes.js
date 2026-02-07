const express = require("express");
const { updateUserRole } = require("../controllers/roleController");
const router = express.Router();

// Route to update user role (with authentication)
router.put("/switch/:userId", updateUserRole);

module.exports = router;
