const express = require("express");
const router = express.Router();
const purchaseController = require("../controllers/purchaseController");

// Route for buyers to make an offer
router.post("/offer/:productId", purchaseController.makeOffer);

// Route for sellers to accept or decline an offer
router.patch("/offer/:productId", purchaseController.respondToOffer);

// Route for getting offer details
router.get("/offer/:offerId", purchaseController.getOfferDetails);

// Route to book a rental
router.post("/rent/:productId", purchaseController.bookRental);

module.exports = router;
