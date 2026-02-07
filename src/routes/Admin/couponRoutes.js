const express = require('express');
const router = express.Router();
const couponController = require('../../controllers/Admin/couponController');
const { auth } = require('../../middlewares/auth');
const { adminPermissionCheck } = require('../../middlewares/adminPermissionCheck');
const { adminauth } = require("../../middlewares/adminAuth");
const coupon = require('../../models/coupon');

// Create a new coupon
router.post("/createCoupon", adminauth, couponController.createCoupon);

// Get all coupons
router.get("/getCoupons", couponController.getCoupons);

router.post("/verify", auth, couponController.verifyCoupon);
// Get a coupon by ID
router.get("/getCoupon/:id", couponController.getCouponById);

// Update an existing coupon
router.put("/updateCoupon/:id", adminauth, couponController.updateCoupon);
// router.get("/getCoupon", couponController.getCoupon);

// Delete a coupon
router.delete("/deleteCoupon/:id", adminauth, couponController.deleteCoupon);
// adminPermissionCheck(["DeleteCoupon"]),


module.exports = router;
