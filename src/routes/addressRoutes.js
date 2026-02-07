const express = require("express");
const router = express.Router();
const {
  createAddress,
  getAddresses,
  editAddress,
  deleteAddress,
  setDefaultAddress,
} = require("../controllers/addressController");
const { auth } = require("../middlewares/auth");

// Create a new address
router.post("/add",auth , createAddress);

// Get all addresses for the logged-in user
router.get("/get", auth, getAddresses);

// Edit an address
router.put("/edit/:addressId", auth, editAddress);

// Delete an address
router.delete("/delete/:addressId", auth, deleteAddress);

// Set an address as the default
router.patch("/default/:addressId", auth, setDefaultAddress);

module.exports = router;
