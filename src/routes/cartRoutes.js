const express = require("express");
const { auth } = require("../middlewares/auth");
const { Addtocart, removeProductFromCart, getUsercart, EmptyCart, updateQuantity, addToCartWithOffer } = require("../controllers/cartController");
const cartRouter = express.Router();
cartRouter.get("/details", auth, getUsercart);
cartRouter.post("/add", auth, Addtocart)
cartRouter.post("/add-offer", auth, addToCartWithOffer)

cartRouter.put("/remove/:productId", auth, removeProductFromCart);

cartRouter.put("/empty", auth, EmptyCart);

cartRouter.put("/update", auth, updateQuantity);

module.exports = cartRouter;
