const express = require("express");
const { addReview, getBuyerProductReviews, editReview} = require("../controllers/reviewController");
const { auth } = require("../middlewares/auth");


const router = express.Router();

// Add a new review
router.post("/submit-review", auth, addReview);

router.get('/buyer-products', auth, getBuyerProductReviews);

router.patch('/edit-review', auth, editReview);




module.exports = router;
