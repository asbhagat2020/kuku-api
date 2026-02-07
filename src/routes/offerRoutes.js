// const express = require("express");
// const {
//   createOffer,
//   getOffersByUser, // Updated from getOffersByProduct
//   acceptOffer,
//   rejectOffer,
// } = require("../controllers/offerControllers");
// const { auth } = require("../middlewares/auth");

// const router = express.Router();

// router.post("/add/:productId", auth, createOffer);

// router.get("/get", auth, getOffersByUser); // Updated route

// router.patch("/accept/:offerId", auth, acceptOffer);

// router.patch("/reject/:offerId", auth, rejectOffer);

// module.exports = router;





const express = require("express");
const { createOffer, updateOfferStatus, getRemainingOfferCount, getOffers, acceptOffer, rejectOffer } = require("../controllers/offerControllers");
const { auth } = require("../middlewares/auth");
const router = express.Router();


router.post("/create", auth, createOffer);
router.post("/update", auth, updateOfferStatus);
// router.post("/checkout", auth, checkoutOffer);
router.get("/remaining/:productId", auth, getRemainingOfferCount);
router.get("/get", auth, getOffers);

router.patch("/accept/:id", auth, acceptOffer);
router.patch("/reject/:id", auth, rejectOffer);

module.exports = router;