const express = require("express");
const { getWishlist, AddtoWishlist, RemoveProduct } = require("../controllers/wishlistController");
const { auth } = require("../middlewares/auth");
const wishlistRouter = express.Router();

wishlistRouter.get("/", auth, getWishlist);

wishlistRouter.post("/add", auth, AddtoWishlist);

wishlistRouter.put("/remove/:productId", auth, RemoveProduct);

module.exports = wishlistRouter;