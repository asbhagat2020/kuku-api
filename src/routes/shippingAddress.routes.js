const express = require("express");
const { auth } = require("../middlewares/auth");
const { addShippingAddress, editShippingAddress, deleteShippingAddress, getAllShippingAddresses } = require("../controllers/shippinAddressController");

const shippingAddressRouter = express.Router();

shippingAddressRouter.post("/add", auth, addShippingAddress);

shippingAddressRouter.put("/edit/:addressId", auth, editShippingAddress);
shippingAddressRouter.delete("/delete/:addressId", auth, deleteShippingAddress);



shippingAddressRouter.get("/", auth, getAllShippingAddresses);


module.exports = shippingAddressRouter;