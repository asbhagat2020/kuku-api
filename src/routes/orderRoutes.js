const express = require("express");
const {
  getUserOrders,
  getOrderDetails,getAllOrderDetails,
  trackOrder,updateOrder,
  returnOrder,
  rentCreateOrder,
  createOrder,
  getAllOrderSellerBuyer,
  getCo2UserOrders,
  createOfferOrder,
  RentedRefundDeposit,
  FullRefundCancelledOrder,
  getCancelledOrders,
  buyerReturnDetailUpdate,
  updateReturnOrder,
  getOrderById,
  updateRentedReturnOrder
} = require("../controllers/orderController");
const { auth } = require("../middlewares/auth");


const router = express.Router();

router.post("/create" , auth, createOrder);
router.post("/rentcreate" , auth, rentCreateOrder);
router.post("/create-offer" , auth, createOfferOrder);
router.patch("/updateOrder/:id", updateOrder);
router.patch('/updateReturnOrder/:id', updateReturnOrder);
router.patch('/updateRentedReturnOrder/:id', updateRentedReturnOrder);
router.patch('/rentedrefund/:id', RentedRefundDeposit);
router.post('/cancelledrefund/:id', FullRefundCancelledOrder);

// Get all orders for the user (ongoing and past)
router.get("/UserOrders/:userId", getUserOrders);


router.get("/UserCo2/:userId", getCo2UserOrders);

// Get order details by order ID
router.get("/OrderDetails/:orderId", getOrderDetails);

//Get All Orders
router.get("/get/all", getAllOrderDetails);
router.get('/get/:id', getOrderById); // New route
router.get("/get/all-cancelled", getCancelledOrders);

router.get("/get/sellerBuyer", getAllOrderSellerBuyer);

router.post("/return/:orderId", auth, returnOrder);

router.post("/buyer-return/:orderId", auth, buyerReturnDetailUpdate);

// Track current order status
router.get("/track/:orderId", trackOrder);

module.exports = router;
