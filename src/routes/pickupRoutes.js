


// routes/pickupRoutes.js
const express = require("express");
const router = express.Router();
const pickupController = require("../controllers/pickupController");
const { auth } = require("../middlewares/auth");
const { adminauth } = require("../middlewares/adminAuth");

// User routes
router.get("/get", auth, pickupController.getPickupAddresses);
router.get('/get/:sellerId', auth, pickupController.getPickupAddressesBySeller);
router.post("/address", auth, pickupController.createNewPickupAddress);
router.put("/edit/:addressId", auth, pickupController.editPickupAddress);
router.patch("/pickupAddress/:addressId", auth, pickupController.editPickupAddressByUser);
router.delete("/delete/:addressId", auth, pickupController.deletePickupAddress);
router.patch("/default/:addressId", auth, pickupController.setDefaultPickupAddress);


// Admin routes
router.get("/admin/get", adminauth, pickupController.getPickupAddresses);
router.post("/admin/address", adminauth, pickupController.createNewPickupAddress);
router.put("/admin/edit/:addressId", adminauth, pickupController.editPickupAddress);
router.delete("/admin/delete/:addressId", adminauth, pickupController.deletePickupAddress);
router.patch("/admin/default/:addressId", adminauth, pickupController.setDefaultPickupAddress);

// Admin-specific routes
router.get("/admin/sellers/addresses", adminauth, pickupController.getAllSellerPickupAddresses);
router.get("/admin/seller/:sellerId/addresses", adminauth, pickupController.getSellerPickupAddresses);
router.post("/admin/assign/:addressId", adminauth, pickupController.assignPickupAddressToSeller);

module.exports = router;