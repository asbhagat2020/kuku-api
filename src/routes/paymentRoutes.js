// routes/stripeRoutes.js
const express = require("express");
const router = express.Router();
const { auth } = require("../middlewares/auth");
const { buyMakePayment, rentMakePayment, checkoutWithOffer } = require("../controllers/paymentController");

// Routes for Stripe payments
router.post("/buyMakePayment", auth, buyMakePayment);
router.post("/rentMakePayment", auth, rentMakePayment);
router.post("/checkout-offer", auth, checkoutWithOffer);

// // Handle Stripe webhooks - important for confirming successful payments
// router.post("/webhook", express.raw({ type: 'application/json' }), handleWebhook);

module.exports = router;