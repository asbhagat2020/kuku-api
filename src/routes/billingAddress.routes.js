const express = require("express");
const { auth } = require("../middlewares/auth");
const { addBillingAddress, editBillingAddress, deleteBillingAddress, getAllBillingAddresses } = require("../controllers/billingAddressController");


const billingAddressRouter = express.Router();

billingAddressRouter.post("/add", auth, addBillingAddress);

billingAddressRouter.put("/edit/:addressId", auth, editBillingAddress);
billingAddressRouter.delete("/delete/:addressId", auth, deleteBillingAddress);



billingAddressRouter.get("/", auth, getAllBillingAddresses);


module.exports = billingAddressRouter;