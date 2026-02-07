// const express = require("express");
// const router = express.Router();
// const Order = require("../models/order");
// const Kukuit = require("../models/kukuit");
// const Giveaway = require("../models/Giveaway"); // NEW: Giveaway model

// const {
//   notifyPickupCompleted,
//   notifyDeliveredKukuWarehouse,
//   notifyOutForDelivery,
//   notifyDeliveredToBuyer,
//   notifyDeliveryToSeller,
//   notifyOutForReverseDelivery,
//   notifyRtoDelivered,

//   // Reuse for Kukuit
//   notifyPickupCompletedKukuit = notifyPickupCompleted,
//   notifyDeliveredKukuWarehouseKukuit = notifyDeliveredKukuWarehouse,
//   notifyOutForDeliveryKukuit = notifyOutForDelivery,

//   // NEW: Reuse for Giveaway
//   notifyPickupCompletedGiveaway = notifyPickupCompleted,
//   notifyDeliveredKukuWarehouseGiveaway = notifyDeliveredKukuWarehouse,
//   notifyOutForDeliveryGiveaway = notifyOutForDelivery,
// } = require("../utils/notificationService");
// const { sendOrderStatusNotification } = require("../controllers/firebaseNotificationController");

// require("dotenv").config();

// router.post("/shipmentWebhook", async (req, res) => {
//   console.log("Webhook Hit! Payload:", JSON.stringify(req.body, null, 2));
//   try {
//     const { event, customer_reference_number: referenceId, awbNumber = '', reference_no = '' } = req.body;
//     const effectiveAwbNumber = awbNumber || reference_no;

//     if (!referenceId || !effectiveAwbNumber) {
//       console.error("Missing referenceId or AWB number in webhook payload");
//       return res.status(400).json({ message: "Invalid webhook payload: missing referenceId or AWB number" });
//     }

//     let updates = {};
//     let processed = false;

//     // ========================================
//     // 1. HANDLE ORDER
//     // ========================================
//     const order = await Order.findById(referenceId)
//       .populate({
//         path: "products.product",
//         populate: { path: "seller" },
//       })
//       .populate("buyer");

//     if (order) {
//       const sellerEmail = order.products[0]?.product?.seller?.email || "default@example.com";
//       const buyerEmail = order.buyer?.email || "defaultbuyer@example.com";

//       const pickupStatusHistory = [...(order.processingDetails?.pickupDetails?.pickupStatusHistory || [])].map(item => ({ ...item }));
//       const deliveryStatusHistory = [...(order.processingDetails?.deliveryDetails?.deliveryStatusHistory || [])].map(item => ({ ...item }));
//       const returnStatusHistory = [...(order.processingDetails?.returnDetails?.returnStatusHistory || [])].map(item => ({ ...item }));
//       const qcRejectedHistory = [...(order.processingDetails?.qcRejectedItemDetail?.qcRejectedItemDetailHistory || [])].map(item => ({ ...item }));
//       const orderStatusHistory = [...(order.orderStatusHistory || [])].map(item => ({ ...item }));

//       const isLeg1 = effectiveAwbNumber.trim() === order.processingDetails?.pickupDetails?.awbNumber?.toString().trim();
//       const isLeg2 = effectiveAwbNumber.trim() === order.processingDetails?.deliveryDetails?.trackingNumber?.toString().trim();
//       const isReturn = effectiveAwbNumber.trim() === order.processingDetails?.returnDetails?.trackingNumber?.toString().trim();
//       const isQcReject = effectiveAwbNumber.trim() === order.processingDetails?.qcRejectedItemDetail?.trackingNumber?.toString().trim();

//       console.log(`Order AWB Checks - isLeg1: ${isLeg1}, isLeg2: ${isLeg2}, isReturn: ${isReturn}, isQcReject: ${isQcReject}`);

//       const normalizedEvent = event?.trim().toLowerCase();

//       if (normalizedEvent === "pickup completed") {
//         console.log("Order Event: Pickup Completed");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Pickup Completed",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             orderStatus: "Pickup Completed from Seller",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompleted(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Pickup Completed",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             orderStatus: "Pickup Completed from Kuku Warehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Pickup Completed from Kuku Warehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompleted(buyerEmail, referenceId, effectiveAwbNumber);
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Pickup Completed",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected Pickup Completed",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Pickup Completed", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompleted(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//       }
//       else if (normalizedEvent === "reached at hub") {
//         console.log("Order Event: Reached At Hub");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Reached At Hub",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Reached At Hub",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Reached At Hub",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         }
//       }
//       else if (normalizedEvent === "inscan at hub") {
//         console.log("Order Event: Inscan At Hub");
//         if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Inscan At Hub",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Inscan At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "In-Scan at Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "In-Scan at Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Inscan At Hub",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Inscan At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected In-Scan at Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected In-Scan at Hub", timestamp: new Date() },
//             ],
//           };
//         }
//       }
//       else if (normalizedEvent === "out for delivery") {
//         console.log("Order Event: Out For Delivery");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Out For Delivery",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out For Delivery", timestamp: new Date() },
//             ],
//             orderStatus: "Out for Delivery from Jeebly",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Out for Delivery from Jeebly", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Out For Delivery",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Out For Delivery", timestamp: new Date() },
//             ],
//             orderStatus: "Out for Delivery from Jeebly",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Out for Delivery from Jeebly", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(buyerEmail, referenceId, effectiveAwbNumber);
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Out For Delivery",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Out For Delivery", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected Out For Delivery",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Out For Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//       }
//       else if (normalizedEvent === "delivered") {
//         console.log("Order Event: Delivered");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Delivered",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "In KukuWarehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouse(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Delivered",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredToBuyer(buyerEmail, referenceId, effectiveAwbNumber);
//           await notifyDeliveryToSeller(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Delivered",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouse(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//       }
//       else if (normalizedEvent === "rto") {
//         console.log("Order Event: RTO");
//         if (isReturn) {
//           updates = {
//             "processingDetails.returnDetails.returnStatus": "Return Picked Up",
//             "processingDetails.returnDetails.returnStatusHistory": [
//               ...returnStatusHistory,
//               { status: "Return Picked Up", timestamp: new Date() },
//             ],
//             orderStatus: "Return Picked Up",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Picked Up", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForReverseDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "RTO",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "RTO", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected RTO",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected RTO", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForReverseDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//       }
//       else if (normalizedEvent === "rto delivered") {
//         console.log("Order Event: RTO Delivered");
//         if (isReturn) {
//           updates = {
//             "processingDetails.returnDetails.returnStatus": "Return Delivered",
//             "processingDetails.returnDetails.returnStatusHistory": [
//               ...returnStatusHistory,
//               { status: "Return Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "Rented Return Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Rented Return Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyRtoDelivered(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber,
//             order.processingDetails.qualityChecklist.rejectionReason
//           );
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "RTO Delivered",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "RTO Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected RTO Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected RTO Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyRtoDelivered(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber,
//             order.processingDetails.qualityChecklist.rejectionReason
//           );
//         }
//       }

//       if (Object.keys(updates).length > 0) {
//         console.log(`Applying Order updates for event: ${normalizedEvent}`);
//         const updateResult = await Order.findByIdAndUpdate(referenceId, { $set: updates }, { new: true });
//         console.log("Order Update Successful - New orderStatus:", updateResult.orderStatus);

//         try {
//           console.log(`🔔 Webhook: Triggering admin notification for status: ${updateResult.orderStatus}`);
//           await sendOrderStatusNotification({ orderId: referenceId, status: updateResult.orderStatus });
//         } catch (notifError) {
//           console.error("Webhook notification failed:", notifError); // Silent fail
//         }

//         processed = true;
//         return res.status(200).json({ message: "Order Webhook processed successfully", referenceId, event });
//       }
//     }

//     // ========================================
//     // 2. HANDLE KUKUIT
//     // ========================================
//     if (!processed) {
//       const kukuit = await Kukuit.findById(referenceId).populate("seller");
//       if (kukuit) {
//         const sellerEmail = kukuit.seller?.email || "default@example.com";

//         const pickupStatusHistory = [...(kukuit.kukuitProcessingDetails?.pickupDetails?.pickupStatusHistory || [])].map(item => ({ ...item }));
//         const kukuitStatusHistory = [...(kukuit.kukuitStatusHistory || [])].map(item => ({ ...item }));

//         const isPickupLeg = effectiveAwbNumber.trim() === kukuit.kukuitProcessingDetails?.pickupDetails?.awbNumber?.toString().trim();
//         console.log(`Kukuit AWB Check - isPickupLeg: ${isPickupLeg}`);

//         const normalizedEvent = event?.trim().toLowerCase();

//         if (normalizedEvent === "pickup completed" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Pickup Completed",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             status: "Pickup Completed from Seller",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompletedKukuit(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         else if (normalizedEvent === "reached at hub" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Reached At Hub",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             status: "Reached At Hub",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         }
//         else if (normalizedEvent === "out for delivery" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Out for Delivery",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//             status: "Out for Delivery",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDeliveryKukuit(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         else if (normalizedEvent === "delivered" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Delivered",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             status: "In KukuWarehouse",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouseKukuit(sellerEmail, referenceId, effectiveAwbNumber);
//         }

//         if (Object.keys(updates).length > 0) {
//           console.log(`Applying Kukuit updates for event: ${normalizedEvent}`);
//           const updateResult = await Kukuit.findByIdAndUpdate(referenceId, { $set: updates }, { new: true });
//           console.log("Kukuit Update Successful - New status:", updateResult.status);
//           processed = true;
//           return res.status(200).json({ message: "Kukuit Webhook processed successfully", referenceId, event });
//         }
//       }
//     }

//     // ========================================
//     // 3. HANDLE GIVEAWAY
//     // ========================================
//     if (!processed) {
//       const giveaway = await Giveaway.findById(referenceId).populate("seller");
//       if (giveaway) {
//         const sellerEmail = giveaway.seller?.email || "default@example.com";

//         const pickupStatusHistory = [...(giveaway.giveawayProcessingDetails?.pickupDetails?.pickupStatusHistory || [])].map(item => ({ ...item }));
//         const giveawayStatusHistory = [...(giveaway.giveawayStatusHistory || [])].map(item => ({ ...item }));

//         const isPickupLeg = effectiveAwbNumber.trim() === giveaway.giveawayProcessingDetails?.pickupDetails?.awbNumber?.toString().trim();
//         console.log(`Giveaway AWB Check - isPickupLeg: ${isPickupLeg}`);

//         const normalizedEvent = event?.trim().toLowerCase();

//         if (normalizedEvent === "pickup completed" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Pickup Completed",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             status: "Pickup Completed from Seller",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompletedGiveaway(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         else if (normalizedEvent === "reached at hub" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Reached At Hub",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             status: "Reached At Hub",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         }
//         else if (normalizedEvent === "out for delivery" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Out for Delivery",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//             status: "Out for Delivery",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDeliveryGiveaway(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         else if (normalizedEvent === "delivered" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Delivered",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             status: "In KukuWarehouse",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouseGiveaway(sellerEmail, referenceId, effectiveAwbNumber);
//         }

//         if (Object.keys(updates).length > 0) {
//           console.log(`Applying Giveaway updates for event: ${normalizedEvent}`);
//           const updateResult = await Giveaway.findByIdAndUpdate(referenceId, { $set: updates }, { new: true });
//           console.log("Giveaway Update Successful - New status:", updateResult.status);
//           processed = true;
//           return res.status(200).json({ message: "Giveaway Webhook processed successfully", referenceId, event });
//         }
//       }
//     }

//     // ========================================
//     // 4. NOT FOUND
//     // ========================================
//     if (!processed) {
//       console.log("No matching Order, Kukuit, or Giveaway found for referenceId:", referenceId);
//       return res.status(404).json({ message: "No matching Order, Kukuit, or Giveaway found" });
//     }

//   } catch (error) {
//     console.error("Webhook error:", error.message, error.stack);
//     res.status(500).json({ message: "Webhook processing failed", error: error.message });
//   }
// });

// module.exports = router;

// const express = require("express");
// const router = express.Router();
// const Order = require("../models/order");
// const Kukuit = require("../models/kukuit");
// const Giveaway = require("../models/Giveaway"); // NEW: Giveaway model

// const {
//   notifyPickupCompleted,
//   notifyDeliveredKukuWarehouse,
//   notifyOutForDelivery,
//   notifyDeliveredToBuyer,
//   notifyDeliveryToSeller,
//   notifyOutForReverseDelivery,
//   notifyRtoDelivered,

//   // Reuse for Kukuit
//   notifyPickupCompletedKukuit = notifyPickupCompleted,
//   notifyDeliveredKukuWarehouseKukuit = notifyDeliveredKukuWarehouse,
//   notifyOutForDeliveryKukuit = notifyOutForDelivery,

//   // NEW: Reuse for Giveaway
//   notifyPickupCompletedGiveaway = notifyPickupCompleted,
//   notifyDeliveredKukuWarehouseGiveaway = notifyDeliveredKukuWarehouse,
//   notifyOutForDeliveryGiveaway = notifyOutForDelivery,

//   // NEW: For Return Flow (reuse where possible, add specifics if needed)
//   notifyReturnPickupCompleted, // NEW: Notify buyer for return pickup completed
//   notifyReturnDeliveredToWarehouse, // NEW: Notify admin/warehouse for delivered to warehouse
//   notifyReturnSellerDelivery, // NEW: Notify seller for QC fail delivery
// } = require("../utils/notificationService");
// const { sendOrderStatusNotification } = require("../controllers/firebaseNotificationController");

// require("dotenv").config();

// router.post("/shipmentWebhook", async (req, res) => {
//   console.log("Webhook Hit! Payload:", JSON.stringify(req.body, null, 2));
//   try {
//     const { event, customer_reference_number: referenceId, awbNumber = '', reference_no = '' } = req.body;
//     const effectiveAwbNumber = awbNumber || reference_no;

//     if (!referenceId || !effectiveAwbNumber) {
//       console.error("Missing referenceId or AWB number in webhook payload");
//       return res.status(400).json({ message: "Invalid webhook payload: missing referenceId or AWB number" });
//     }

//     let updates = {};
//     let processed = false;

//     // ========================================
//     // 1. HANDLE ORDER
//     // ========================================
//     const order = await Order.findById(referenceId)
//       .populate({
//         path: "products.product",
//         populate: { path: "seller" },
//       })
//       .populate("buyer");

//     if (order) {
//       const sellerEmail = order.products[0]?.product?.seller?.email || "default@example.com";
//       const buyerEmail = order.buyer?.email || "defaultbuyer@example.com";

//       const pickupStatusHistory = [...(order.processingDetails?.pickupDetails?.pickupStatusHistory || [])].map(item => ({ ...item }));
//       const deliveryStatusHistory = [...(order.processingDetails?.deliveryDetails?.deliveryStatusHistory || [])].map(item => ({ ...item }));
//       const returnStatusHistory = [...(order.processingDetails?.returnDetails?.returnStatusHistory || [])].map(item => ({ ...item }));
//       const qcRejectedHistory = [...(order.processingDetails?.qcRejectedItemDetail?.qcRejectedItemDetailHistory || [])].map(item => ({ ...item }));
//       const orderStatusHistory = [...(order.orderStatusHistory || [])].map(item => ({ ...item }));

//       // NEW: For returnProcessingDetails
//       const returnBuyerPickupHistory = [...(order.returnProcessingDetails?.buyerPickup?.pickupStatusHistory || [])].map(item => ({ ...item }));
//       const returnSellerDeliveryHistory = [...(order.returnProcessingDetails?.sellerDelivery?.deliveryStatusHistory || [])].map(item => ({ ...item }));

//       const isLeg1 = effectiveAwbNumber.trim() === order.processingDetails?.pickupDetails?.awbNumber?.toString().trim();
//       const isLeg2 = effectiveAwbNumber.trim() === order.processingDetails?.deliveryDetails?.trackingNumber?.toString().trim();
//       const isReturn = effectiveAwbNumber.trim() === order.processingDetails?.returnDetails?.trackingNumber?.toString().trim();
//       const isQcReject = effectiveAwbNumber.trim() === order.processingDetails?.qcRejectedItemDetail?.trackingNumber?.toString().trim();

//       // NEW: Return-specific AWB checks
//       const isReturnBuyerPickup = effectiveAwbNumber.trim() === order.returnProcessingDetails?.buyerPickup?.trackingNumber?.toString().trim();
//       const isReturnSellerDelivery = effectiveAwbNumber.trim() === order.returnProcessingDetails?.sellerDelivery?.trackingNumber?.toString().trim();

//       console.log(`Order AWB Checks - isLeg1: ${isLeg1}, isLeg2: ${isLeg2}, isReturn: ${isReturn}, isQcReject: ${isQcReject}`);
//       console.log(`Return AWB Checks - isReturnBuyerPickup: ${isReturnBuyerPickup}, isReturnSellerDelivery: ${isReturnSellerDelivery}`);

//       const normalizedEvent = event?.trim().toLowerCase();

//       if (normalizedEvent === "pickup completed") {
//         console.log("Order Event: Pickup Completed");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Pickup Completed",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             orderStatus: "Pickup Completed from Seller",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompleted(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Pickup Completed",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             orderStatus: "Pickup Completed from Kuku Warehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Pickup Completed from Kuku Warehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompleted(buyerEmail, referenceId, effectiveAwbNumber);
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Pickup Completed",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected Pickup Completed",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Pickup Completed", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompleted(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         // NEW: For return buyer pickup
//         else if (isReturnBuyerPickup) {
//           updates = {
//             "returnProcessingDetails.buyerPickup.pickupStatus": "Picked Up",
//             "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
//               ...returnBuyerPickupHistory,
//               { status: "Picked Up", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             "returnProcessingDetails.buyerPickup.pickedUpAt": new Date(),
//             orderStatus: "Return Picked Up",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Picked Up", timestamp: new Date() },
//             ],
//           };
//           await notifyReturnPickupCompleted(buyerEmail, referenceId, effectiveAwbNumber); // Notify buyer
//         }
//         // NEW: For return seller delivery (QC Fail pickup from warehouse)
//         else if (isReturnSellerDelivery) {
//           updates = {
//             "returnProcessingDetails.sellerDelivery.deliveryStatus": "Picked Up",
//             "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
//               ...returnSellerDeliveryHistory,
//               { status: "Picked Up", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             orderStatus: "Return Delivered to Seller", // Or intermediate status
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Delivered to Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyReturnSellerDelivery(sellerEmail, referenceId, effectiveAwbNumber); // Notify seller
//         }
//       }
//       else if (normalizedEvent === "reached at hub") {
//         console.log("Order Event: Reached At Hub");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Reached At Hub",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Reached At Hub",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Reached At Hub",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         }
//         // NEW: For return flows
//         else if (isReturnBuyerPickup) {
//           updates = {
//             "returnProcessingDetails.buyerPickup.pickupStatus": "In Transit",
//             "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
//               ...returnBuyerPickupHistory,
//               { status: "In Transit", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             orderStatus: "Return In Transit to Warehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return In Transit to Warehouse", timestamp: new Date() },
//             ],
//           };
//         } else if (isReturnSellerDelivery) {
//           updates = {
//             "returnProcessingDetails.sellerDelivery.deliveryStatus": "In Transit",
//             "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
//               ...returnSellerDeliveryHistory,
//               { status: "In Transit", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             orderStatus: "Return In Transit to Seller",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return In Transit to Seller", timestamp: new Date() },
//             ],
//           };
//         }
//       }
//       else if (normalizedEvent === "inscan at hub") {
//         console.log("Order Event: Inscan At Hub");
//         if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Inscan At Hub",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Inscan At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "In-Scan at Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "In-Scan at Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Inscan At Hub",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Inscan At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected In-Scan at Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected In-Scan at Hub", timestamp: new Date() },
//             ],
//           };
//         }
//         // NEW: For return flows (similar to normal)
//         else if (isReturnBuyerPickup || isReturnSellerDelivery) {
//           const targetField = isReturnBuyerPickup ? "returnProcessingDetails.buyerPickup" : "returnProcessingDetails.sellerDelivery";
//           const targetHistory = isReturnBuyerPickup ? returnBuyerPickupHistory : returnSellerDeliveryHistory;
//           const statusKey = isReturnBuyerPickup ? "pickupStatus" : "deliveryStatus";
//           const statusHistoryKey = isReturnBuyerPickup ? "pickupStatusHistory" : "deliveryStatusHistory";

//           updates = {
//             [`${targetField}.${statusKey}`]: "Inscan At Hub",
//             [`${targetField}.${statusHistoryKey}`]: [
//               ...targetHistory,
//               { status: "Inscan At Hub", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             orderStatus: `${isReturnBuyerPickup ? "Return" : "Return QC-Rejected"} In-Scan at Hub`,
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: `${isReturnBuyerPickup ? "Return" : "Return QC-Rejected"} In-Scan at Hub`, timestamp: new Date() },
//             ],
//           };
//         }
//       }
//       else if (normalizedEvent === "out for delivery") {
//         console.log("Order Event: Out For Delivery");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Out For Delivery",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out For Delivery", timestamp: new Date() },
//             ],
//             orderStatus: "Out for Delivery from Jeebly",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Out for Delivery from Jeebly", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Out For Delivery",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Out For Delivery", timestamp: new Date() },
//             ],
//             orderStatus: "Out for Delivery from Jeebly",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Out for Delivery from Jeebly", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(buyerEmail, referenceId, effectiveAwbNumber);
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Out For Delivery",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Out For Delivery", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected Out For Delivery",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Out For Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         // NEW: For return flows
//         else if (isReturnBuyerPickup) {
//           updates = {
//             "returnProcessingDetails.buyerPickup.pickupStatus": "Out for Delivery",
//             "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
//               ...returnBuyerPickupHistory,
//               { status: "Out for Delivery", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             orderStatus: "Return Out for Delivery to Warehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Out for Delivery to Warehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForReverseDelivery(buyerEmail, referenceId, effectiveAwbNumber); // Reuse or new
//         } else if (isReturnSellerDelivery) {
//           updates = {
//             "returnProcessingDetails.sellerDelivery.deliveryStatus": "Out for Delivery",
//             "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
//               ...returnSellerDeliveryHistory,
//               { status: "Out for Delivery", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             orderStatus: "Return Out for Delivery to Seller",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Out for Delivery to Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForReverseDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//       }
//       else if (normalizedEvent === "delivered") {
//         console.log("Order Event: Delivered");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Delivered",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "In KukuWarehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouse(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Delivered",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredToBuyer(buyerEmail, referenceId, effectiveAwbNumber);
//           await notifyDeliveryToSeller(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "Delivered",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouse(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         // NEW: For return buyer pickup delivered to warehouse
//         else if (isReturnBuyerPickup) {
//           updates = {
//             "returnProcessingDetails.buyerPickup.pickupStatus": "Delivered to Warehouse",
//             "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
//               ...returnBuyerPickupHistory,
//               { status: "Delivered to Warehouse", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             orderStatus: "Return In KukuWarehouse",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyReturnDeliveredToWarehouse(buyerEmail, referenceId, effectiveAwbNumber); // Notify for warehouse arrival
//         }
//         // NEW: For return seller delivery (QC Fail delivered to seller)
//         else if (isReturnSellerDelivery) {
//           updates = {
//             "returnProcessingDetails.sellerDelivery.deliveryStatus": "Delivered to Seller",
//             "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
//               ...returnSellerDeliveryHistory,
//               { status: "Delivered to Seller", timestamp: new Date(), updatedBy: null, notes: "" },
//             ],
//             "returnProcessingDetails.sellerDelivery.deliveredAt": new Date(),
//             orderStatus: "Return Delivered to Seller",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Delivered to Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyReturnSellerDelivery(sellerEmail, referenceId, effectiveAwbNumber); // Final notify to seller
//         }
//       }
//       else if (normalizedEvent === "rto") {
//         console.log("Order Event: RTO");
//         if (isReturn) {
//           updates = {
//             "processingDetails.returnDetails.returnStatus": "Return Picked Up",
//             "processingDetails.returnDetails.returnStatusHistory": [
//               ...returnStatusHistory,
//               { status: "Return Picked Up", timestamp: new Date() },
//             ],
//             orderStatus: "Return Picked Up",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Picked Up", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForReverseDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "RTO",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "RTO", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected RTO",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected RTO", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForReverseDelivery(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         // NEW: For return flows (if RTO specific, but reuse if similar)
//       }
//       else if (normalizedEvent === "rto delivered") {
//         console.log("Order Event: RTO Delivered");
//         if (isReturn) {
//           updates = {
//             "processingDetails.returnDetails.returnStatus": "Return Delivered",
//             "processingDetails.returnDetails.returnStatusHistory": [
//               ...returnStatusHistory,
//               { status: "Return Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "Rented Return Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Rented Return Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyRtoDelivered(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber,
//             order.processingDetails.qualityChecklist.rejectionReason
//           );
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "RTO Delivered",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory": [
//               ...qcRejectedHistory,
//               { status: "RTO Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "QC-Rejected RTO Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected RTO Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyRtoDelivered(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber,
//             order.processingDetails.qualityChecklist.rejectionReason
//           );
//         }
//         // NEW: For return seller delivery RTO if applicable
//       }

//       if (Object.keys(updates).length > 0) {
//         console.log(`Applying Order updates for event: ${normalizedEvent}`);
//         const updateResult = await Order.findByIdAndUpdate(referenceId, { $set: updates }, { new: true });
//         console.log("Order Update Successful - New orderStatus:", updateResult.orderStatus);

//         try {
//           console.log(`🔔 Webhook: Triggering admin notification for status: ${updateResult.orderStatus}`);
//           await sendOrderStatusNotification({ orderId: referenceId, status: updateResult.orderStatus });
//         } catch (notifError) {
//           console.error("Webhook notification failed:", notifError); // Silent fail
//         }

//         processed = true;
//         return res.status(200).json({ message: "Order Webhook processed successfully", referenceId, event });
//       }
//     }

//     // ========================================
//     // 2. HANDLE KUKUIT
//     // ========================================
//     if (!processed) {
//       const kukuit = await Kukuit.findById(referenceId).populate("seller");
//       if (kukuit) {
//         const sellerEmail = kukuit.seller?.email || "default@example.com";

//         const pickupStatusHistory = [...(kukuit.kukuitProcessingDetails?.pickupDetails?.pickupStatusHistory || [])].map(item => ({ ...item }));
//         const kukuitStatusHistory = [...(kukuit.kukuitStatusHistory || [])].map(item => ({ ...item }));

//         const isPickupLeg = effectiveAwbNumber.trim() === kukuit.kukuitProcessingDetails?.pickupDetails?.awbNumber?.toString().trim();
//         console.log(`Kukuit AWB Check - isPickupLeg: ${isPickupLeg}`);

//         const normalizedEvent = event?.trim().toLowerCase();

//         if (normalizedEvent === "pickup completed" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Pickup Completed",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             status: "Pickup Completed from Seller",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompletedKukuit(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         else if (normalizedEvent === "reached at hub" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Reached At Hub",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             status: "Reached At Hub",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         }
//         else if (normalizedEvent === "out for delivery" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Out for Delivery",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//             status: "Out for Delivery",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDeliveryKukuit(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         else if (normalizedEvent === "delivered" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Delivered",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             status: "In KukuWarehouse",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouseKukuit(sellerEmail, referenceId, effectiveAwbNumber);
//         }

//         if (Object.keys(updates).length > 0) {
//           console.log(`Applying Kukuit updates for event: ${normalizedEvent}`);
//           const updateResult = await Kukuit.findByIdAndUpdate(referenceId, { $set: updates }, { new: true });
//           console.log("Kukuit Update Successful - New status:", updateResult.status);
//           processed = true;
//           return res.status(200).json({ message: "Kukuit Webhook processed successfully", referenceId, event });
//         }
//       }
//     }

//     // ========================================
//     // 3. HANDLE GIVEAWAY
//     // ========================================
//     if (!processed) {
//       const giveaway = await Giveaway.findById(referenceId).populate("seller");
//       if (giveaway) {
//         const sellerEmail = giveaway.seller?.email || "default@example.com";

//         const pickupStatusHistory = [...(giveaway.giveawayProcessingDetails?.pickupDetails?.pickupStatusHistory || [])].map(item => ({ ...item }));
//         const giveawayStatusHistory = [...(giveaway.giveawayStatusHistory || [])].map(item => ({ ...item }));

//         const isPickupLeg = effectiveAwbNumber.trim() === giveaway.giveawayProcessingDetails?.pickupDetails?.awbNumber?.toString().trim();
//         console.log(`Giveaway AWB Check - isPickupLeg: ${isPickupLeg}`);

//         const normalizedEvent = event?.trim().toLowerCase();

//         if (normalizedEvent === "pickup completed" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Pickup Completed",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             status: "Pickup Completed from Seller",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompletedGiveaway(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         else if (normalizedEvent === "reached at hub" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Reached At Hub",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             status: "Reached At Hub",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         }
//         else if (normalizedEvent === "out for delivery" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Out for Delivery",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//             status: "Out for Delivery",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDeliveryGiveaway(sellerEmail, referenceId, effectiveAwbNumber);
//         }
//         else if (normalizedEvent === "delivered" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Delivered",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             status: "In KukuWarehouse",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouseGiveaway(sellerEmail, referenceId, effectiveAwbNumber);
//         }

//         if (Object.keys(updates).length > 0) {
//           console.log(`Applying Giveaway updates for event: ${normalizedEvent}`);
//           const updateResult = await Giveaway.findByIdAndUpdate(referenceId, { $set: updates }, { new: true });
//           console.log("Giveaway Update Successful - New status:", updateResult.status);
//           processed = true;
//           return res.status(200).json({ message: "Giveaway Webhook processed successfully", referenceId, event });
//         }
//       }
//     }

//     // ========================================
//     // 4. NOT FOUND
//     // ========================================
//     if (!processed) {
//       console.log("No matching Order, Kukuit, or Giveaway found for referenceId:", referenceId);
//       return res.status(404).json({ message: "No matching Order, Kukuit, or Giveaway found" });
//     }

//   } catch (error) {
//     console.error("Webhook error:", error.message, error.stack);
//     res.status(500).json({ message: "Webhook processing failed", error: error.message });
//   }
// });

// module.exports = router;





// const express = require("express");
// const router = express.Router();
// const Order = require("../models/order");
// const Kukuit = require("../models/kukuit");
// const Giveaway = require("../models/Giveaway");

// const {
//   notifyPickupCompleted,
//   notifyDeliveredKukuWarehouse,
//   notifyOutForDelivery,
//   notifyDeliveredToBuyer,
//   notifyDeliveryToSeller,
//   notifyOutForReverseDelivery,
//   notifyRtoDelivered,

//   // Reuse for Kukuit
//   notifyPickupCompletedKukuit = notifyPickupCompleted,
//   notifyDeliveredKukuWarehouseKukuit = notifyDeliveredKukuWarehouse,
//   notifyOutForDeliveryKukuit = notifyOutForDelivery,

//   // Reuse for Giveaway
//   notifyPickupCompletedGiveaway = notifyPickupCompleted,
//   notifyDeliveredKukuWarehouseGiveaway = notifyDeliveredKukuWarehouse,
//   notifyOutForDeliveryGiveaway = notifyOutForDelivery,

//   // Return Flow
//   notifyReturnPickupCompleted,
//   notifyReturnDeliveredToWarehouse,
//   notifyReturnSellerDelivery, // Only called on FINAL delivery
// } = require("../utils/notificationService");
// const {
//   sendOrderStatusNotification,
// } = require("../controllers/firebaseNotificationController");

// require("dotenv").config();

// router.post("/shipmentWebhook", async (req, res) => {
//   console.log("Webhook Hit! Payload:", JSON.stringify(req.body, null, 2));
//   try {
//     const {
//       event,
//       customer_reference_number: referenceId,
//       awbNumber = "",
//       reference_no = "",
//     } = req.body;
//     const effectiveAwbNumber = awbNumber || reference_no;

//     if (!referenceId || !effectiveAwbNumber) {
//       console.error("Missing referenceId or AWB number in webhook payload");
//       return res.status(400).json({
//         message: "Invalid webhook payload: missing referenceId or AWB number",
//       });
//     }

//     let updates = {};
//     let processed = false;

//     // ========================================
//     // 1. HANDLE ORDER
//     // ========================================
//     const order = await Order.findById(referenceId)
//       .populate({
//         path: "products.product",
//         populate: { path: "seller" },
//       })
//       .populate("buyer");

//     if (order) {
//       const sellerEmail =
//         order.products[0]?.product?.seller?.email || "default@example.com";
//       const buyerEmail = order.buyer?.email || "defaultbuyer@example.com";

//       const pickupStatusHistory = [
//         ...(order.processingDetails?.pickupDetails?.pickupStatusHistory || []),
//       ].map((item) => ({ ...item }));
//       const deliveryStatusHistory = [
//         ...(order.processingDetails?.deliveryDetails?.deliveryStatusHistory ||
//           []),
//       ].map((item) => ({ ...item }));
//       const returnStatusHistory = [
//         ...(order.processingDetails?.returnDetails?.returnStatusHistory || []),
//       ].map((item) => ({ ...item }));
//       const qcRejectedHistory = [
//         ...(order.processingDetails?.qcRejectedItemDetail
//           ?.qcRejectedItemDetailHistory || []),
//       ].map((item) => ({ ...item }));
//       const orderStatusHistory = [...(order.orderStatusHistory || [])].map(
//         (item) => ({ ...item })
//       );

//       // Return Processing Details
//       const returnBuyerPickupHistory = [
//         ...(order.returnProcessingDetails?.buyerPickup?.pickupStatusHistory ||
//           []),
//       ].map((item) => ({ ...item }));
//       const returnSellerDeliveryHistory = [
//         ...(order.returnProcessingDetails?.sellerDelivery
//           ?.deliveryStatusHistory || []),
//       ].map((item) => ({ ...item }));

//       const isLeg1 =
//         effectiveAwbNumber.trim() ===
//         order.processingDetails?.pickupDetails?.awbNumber?.toString().trim();
//       const isLeg2 =
//         effectiveAwbNumber.trim() ===
//         order.processingDetails?.deliveryDetails?.trackingNumber
//           ?.toString()
//           .trim();
//       const isReturn =
//         effectiveAwbNumber.trim() ===
//         order.processingDetails?.returnDetails?.trackingNumber
//           ?.toString()
//           .trim();
//       const isQcReject =
//         effectiveAwbNumber.trim() ===
//         order.processingDetails?.qcRejectedItemDetail?.trackingNumber
//           ?.toString()
//           .trim();

//       const isReturnBuyerPickup =
//         effectiveAwbNumber.trim() ===
//         order.returnProcessingDetails?.buyerPickup?.trackingNumber
//           ?.toString()
//           .trim();
//       const isReturnSellerDelivery =
//         effectiveAwbNumber.trim() ===
//         order.returnProcessingDetails?.sellerDelivery?.trackingNumber
//           ?.toString()
//           .trim();

//       console.log(
//         `Order AWB Checks - isLeg1: ${isLeg1}, isLeg2: ${isLeg2}, isReturn: ${isReturn}, isQcReject: ${isQcReject}`
//       );
//       console.log(
//         `Return AWB Checks - isReturnBuyerPickup: ${isReturnBuyerPickup}, isReturnSellerDelivery: ${isReturnSellerDelivery}`
//       );

//       const normalizedEvent = event?.trim().toLowerCase();

//       // ===================== PICKUP COMPLETED =====================
//       if (normalizedEvent === "pickup completed") {
//         console.log("Order Event: Pickup Completed");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Pickup Completed",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             orderStatus: "Pickup Completed from Seller",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompleted(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus":
//               "Pickup Completed",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             orderStatus: "Pickup Completed from Kuku Warehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               {
//                 status: "Pickup Completed from Kuku Warehouse",
//                 timestamp: new Date(),
//               },
//             ],
//           };
//           await notifyPickupCompleted(
//             buyerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus":
//               "Pickup Completed",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
//               [
//                 ...qcRejectedHistory,
//                 { status: "Pickup Completed", timestamp: new Date() },
//               ],
//             orderStatus: "QC-Rejected Pickup Completed",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Pickup Completed", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompleted(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         }
//         // RETURN: Buyer Pickup
//         else if (isReturnBuyerPickup) {
//           updates = {
//             "returnProcessingDetails.buyerPickup.pickupStatus": "Picked Up",
//             "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
//               ...returnBuyerPickupHistory,
//               {
//                 status: "Picked Up",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             "returnProcessingDetails.buyerPickup.pickedUpAt": new Date(),
//             orderStatus: "Return Picked Up",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Picked Up", timestamp: new Date() },
//             ],
//           };
//           await notifyReturnPickupCompleted(
//             buyerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         }
//         // RETURN: Seller Delivery (QC Fail) - Picked Up from Warehouse
//         else if (isReturnSellerDelivery) {
//           updates = {
//             "returnProcessingDetails.sellerDelivery.deliveryStatus":
//               "Picked Up",
//             "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
//               ...returnSellerDeliveryHistory,
//               {
//                 status: "Picked Up",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             orderStatus: "Return Picked Up from Warehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               {
//                 status: "Return Picked Up from Warehouse",
//                 timestamp: new Date(),
//               },
//             ],
//           };
//           // NO NOTIFICATION HERE — WAIT FOR FINAL DELIVERY
//         }
//       }

//       // ===================== REACHED AT HUB =====================
//       else if (normalizedEvent === "reached at hub") {
//         console.log("Order Event: Reached At Hub");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Reached At Hub",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus":
//               "Reached At Hub",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus":
//               "Reached At Hub",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
//               [
//                 ...qcRejectedHistory,
//                 { status: "Reached At Hub", timestamp: new Date() },
//               ],
//             orderStatus: "QC-Rejected Reached At Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isReturnBuyerPickup) {
//           updates = {
//             "returnProcessingDetails.buyerPickup.pickupStatus": "In Transit",
//             "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
//               ...returnBuyerPickupHistory,
//               {
//                 status: "In Transit",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             orderStatus: "Return In Transit to Warehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               {
//                 status: "Return In Transit to Warehouse",
//                 timestamp: new Date(),
//               },
//             ],
//           };
//         } else if (isReturnSellerDelivery) {
//           updates = {
//             "returnProcessingDetails.sellerDelivery.deliveryStatus":
//               "In Transit",
//             "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
//               ...returnSellerDeliveryHistory,
//               {
//                 status: "In Transit",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             orderStatus: "Return In Transit to Seller",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return In Transit to Seller", timestamp: new Date() },
//             ],
//           };
//         }
//       }

//       // ===================== INSCAN AT HUB =====================
//       else if (normalizedEvent === "inscan at hub") {
//         console.log("Order Event: Inscan At Hub");
//         if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Inscan At Hub",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Inscan At Hub", timestamp: new Date() },
//             ],
//             orderStatus: "In-Scan at Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "In-Scan at Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus":
//               "Inscan At Hub",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
//               [
//                 ...qcRejectedHistory,
//                 { status: "Inscan At Hub", timestamp: new Date() },
//               ],
//             orderStatus: "QC-Rejected In-Scan at Hub",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected In-Scan at Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (isReturnBuyerPickup || isReturnSellerDelivery) {
//           const targetField = isReturnBuyerPickup
//             ? "returnProcessingDetails.buyerPickup"
//             : "returnProcessingDetails.sellerDelivery";
//           const targetHistory = isReturnBuyerPickup
//             ? returnBuyerPickupHistory
//             : returnSellerDeliveryHistory;
//           const statusKey = isReturnBuyerPickup
//             ? "pickupStatus"
//             : "deliveryStatus";
//           const statusHistoryKey = isReturnBuyerPickup
//             ? "pickupStatusHistory"
//             : "deliveryStatusHistory";

//           updates = {
//             [`${targetField}.${statusKey}`]: "Inscan At Hub",
//             [`${targetField}.${statusHistoryKey}`]: [
//               ...targetHistory,
//               {
//                 status: "Inscan At Hub",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             orderStatus: `${
//               isReturnBuyerPickup ? "Return" : "Return QC-Rejected"
//             } In-Scan at Hub`,
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               {
//                 status: `${
//                   isReturnBuyerPickup ? "Return" : "Return QC-Rejected"
//                 } In-Scan at Hub`,
//                 timestamp: new Date(),
//               },
//             ],
//           };
//         }
//       }

//       // ===================== OUT FOR DELIVERY =====================
//       else if (normalizedEvent === "out for delivery") {
//         console.log("Order Event: Out For Delivery");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Out For Delivery",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out For Delivery", timestamp: new Date() },
//             ],
//             orderStatus: "Out for Delivery from Jeebly",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Out for Delivery from Jeebly", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus":
//               "Out For Delivery",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Out For Delivery", timestamp: new Date() },
//             ],
//             orderStatus: "Out for Delivery from Jeebly",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Out for Delivery from Jeebly", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(
//             buyerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus":
//               "Out For Delivery",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
//               [
//                 ...qcRejectedHistory,
//                 { status: "Out For Delivery", timestamp: new Date() },
//               ],
//             orderStatus: "QC-Rejected Out For Delivery",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Out For Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDelivery(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isReturnBuyerPickup) {
//           updates = {
//             "returnProcessingDetails.buyerPickup.pickupStatus":
//               "Out for Delivery",
//             "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
//               ...returnBuyerPickupHistory,
//               {
//                 status: "Out for Delivery",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             orderStatus: "Return Out for Delivery to Warehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               {
//                 status: "Return Out for Delivery to Warehouse",
//                 timestamp: new Date(),
//               },
//             ],
//           };
//           await notifyOutForReverseDelivery(
//             buyerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isReturnSellerDelivery) {
//           updates = {
//             "returnProcessingDetails.sellerDelivery.deliveryStatus":
//               "Out for Delivery",
//             "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
//               ...returnSellerDeliveryHistory,
//               {
//                 status: "Out for Delivery",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             orderStatus: "Return Out for Delivery to Seller",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               {
//                 status: "Return Out for Delivery to Seller",
//                 timestamp: new Date(),
//               },
//             ],
//           };
//           // NO NOTIFICATION HERE — WAIT FOR DELIVERED
//         }
//       }

//       // ===================== DELIVERED =====================
//       else if (normalizedEvent === "delivered") {
//         console.log("Order Event: Delivered");
//         if (isLeg1) {
//           updates = {
//             "processingDetails.pickupDetails.pickupStatus": "Delivered",
//             "processingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "In KukuWarehouse",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouse(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isLeg2) {
//           updates = {
//             "processingDetails.deliveryDetails.deliveryStatus": "Delivered",
//             "processingDetails.deliveryDetails.deliveryStatusHistory": [
//               ...deliveryStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredToBuyer(
//             buyerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//           await notifyDeliveryToSeller(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus":
//               "Delivered",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
//               [
//                 ...qcRejectedHistory,
//                 { status: "Delivered", timestamp: new Date() },
//               ],
//             orderStatus: "QC-Rejected Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouse(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         }
//         // RETURN: Delivered to Warehouse
//         else if (isReturnBuyerPickup) {
//           updates = {
//             "returnProcessingDetails.buyerPickup.pickupStatus":
//               "Delivered to Warehouse",
//             "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
//               ...returnBuyerPickupHistory,
//               {
//                 status: "Delivered to Warehouse",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             orderStatus: "Return In KukuWarehouse",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyReturnDeliveredToWarehouse(
//             buyerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         }
//         // RETURN: Delivered to Seller (FINAL)
//         else if (isReturnSellerDelivery) {
//           updates = {
//             "returnProcessingDetails.sellerDelivery.deliveryStatus":
//               "Delivered to Seller",
//             "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
//               ...returnSellerDeliveryHistory,
//               {
//                 status: "Delivered to Seller",
//                 timestamp: new Date(),
//                 updatedBy: null,
//                 notes: "",
//               },
//             ],
//             "returnProcessingDetails.sellerDelivery.deliveredAt": new Date(),
//             orderStatus: "Return Delivered to Seller",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Delivered to Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyReturnSellerDelivery(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           ); // ONLY HERE
//         }
//       }

//       // ===================== RTO & RTO DELIVERED =====================
//       else if (normalizedEvent === "rto") {
//         console.log("Order Event: RTO");
//         if (isReturn) {
//           updates = {
//             "processingDetails.returnDetails.returnStatus": "Return Picked Up",
//             "processingDetails.returnDetails.returnStatusHistory": [
//               ...returnStatusHistory,
//               { status: "Return Picked Up", timestamp: new Date() },
//             ],
//             orderStatus: "Return Picked Up",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Return Picked Up", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForReverseDelivery(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus": "RTO",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
//               [...qcRejectedHistory, { status: "RTO", timestamp: new Date() }],
//             orderStatus: "QC-Rejected RTO",
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected RTO", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForReverseDelivery(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         }
//       } else if (normalizedEvent === "rto delivered") {
//         console.log("Order Event: RTO Delivered");
//         if (isReturn) {
//           updates = {
//             "processingDetails.returnDetails.returnStatus": "Return Delivered",
//             "processingDetails.returnDetails.returnStatusHistory": [
//               ...returnStatusHistory,
//               { status: "Return Delivered", timestamp: new Date() },
//             ],
//             orderStatus: "Rented Return Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "Rented Return Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyRtoDelivered(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber,
//             order.processingDetails.qualityChecklist.rejectionReason
//           );
//         } else if (isQcReject) {
//           updates = {
//             "processingDetails.qcRejectedItemDetail.rejectedStatus":
//               "RTO Delivered",
//             "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
//               [
//                 ...qcRejectedHistory,
//                 { status: "RTO Delivered", timestamp: new Date() },
//               ],
//             orderStatus: "QC-Rejected RTO Delivered",
//             statusUpdatedAt: new Date(),
//             orderStatusHistory: [
//               ...orderStatusHistory,
//               { status: "QC-Rejected RTO Delivered", timestamp: new Date() },
//             ],
//           };
//           await notifyRtoDelivered(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber,
//             order.processingDetails.qualityChecklist.rejectionReason
//           );
//         }
//       }

//       // APPLY ORDER UPDATES
//       if (Object.keys(updates).length > 0) {
//         console.log(`Applying Order updates for event: ${normalizedEvent}`);
//         const updateResult = await Order.findByIdAndUpdate(
//           referenceId,
//           { $set: updates },
//           { new: true }
//         );
//         console.log(
//           "Order Update Successful - New orderStatus:",
//           updateResult.orderStatus
//         );

//         try {
//           console.log(
//             `Webhook: Triggering admin notification for status: ${updateResult.orderStatus}`
//           );
//           await sendOrderStatusNotification({
//             // orderId: referenceId,
//             // status: updateResult.orderStatus,
//             entityId: referenceId,
//             entityType: "Order",
//             status: updateResult.orderStatus,
//             awbNumber: effectiveAwbNumber,
//           });
//         } catch (notifError) {
//           console.error("Webhook notification failed:", notifError);
//         }

//         processed = true;
//         return res.status(200).json({
//           message: "Order Webhook processed successfully",
//           referenceId,
//           event,
//         });
//       }
//     }

//     // ========================================
//     // 2. HANDLE KUKUIT
//     // ========================================
//     if (!processed) {
//       const kukuit = await Kukuit.findById(referenceId).populate("seller");
//       if (kukuit) {
//         const sellerEmail = kukuit.seller?.email || "default@example.com";
//         const pickupStatusHistory = [
//           ...(kukuit.kukuitProcessingDetails?.pickupDetails
//             ?.pickupStatusHistory || []),
//         ].map((item) => ({ ...item }));
//         const kukuitStatusHistory = [...(kukuit.kukuitStatusHistory || [])].map(
//           (item) => ({ ...item })
//         );

//         const isPickupLeg =
//           effectiveAwbNumber.trim() ===
//           kukuit.kukuitProcessingDetails?.pickupDetails?.awbNumber
//             ?.toString()
//             .trim();
//         console.log(`Kukuit AWB Check - isPickupLeg: ${isPickupLeg}`);

//         const normalizedEvent = event?.trim().toLowerCase();

//         if (normalizedEvent === "pickup completed" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus":
//               "Pickup Completed",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             status: "Pickup Completed from Seller",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompletedKukuit(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (normalizedEvent === "reached at hub" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus":
//               "Reached At Hub",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             status: "Reached At Hub",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (normalizedEvent === "out for delivery" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus":
//               "Out for Delivery",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//             status: "Out for Delivery",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDeliveryKukuit(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (normalizedEvent === "delivered" && isPickupLeg) {
//           updates = {
//             "kukuitProcessingDetails.pickupDetails.pickupStatus": "Delivered",
//             "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             status: "In KukuWarehouse",
//             kukuitStatusHistory: [
//               ...kukuitStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouseKukuit(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         }

//         if (Object.keys(updates).length > 0) {
//           console.log(`Applying Kukuit updates for event: ${normalizedEvent}`);
//           const updateResult = await Kukuit.findByIdAndUpdate(
//             referenceId,
//             { $set: updates },
//             { new: true }
//           );
//           console.log(
//             "Kukuit Update Successful - New status:",
//             updateResult.status
//           );
//           await sendOrderStatusNotification({
//             entityId: referenceId,
//             entityType: "Kukuit",
//             status: updateResult.status,
//             awbNumber: effectiveAwbNumber,
//           });
//           processed = true;
//           return res.status(200).json({
//             message: "Kukuit Webhook processed successfully",
//             referenceId,
//             event,
//           });
//         }
//       }
//     }

//     // ========================================
//     // 3. HANDLE GIVEAWAY
//     // ========================================
//     if (!processed) {
//       const giveaway = await Giveaway.findById(referenceId).populate("seller");
//       if (giveaway) {
//         const sellerEmail = giveaway.seller?.email || "default@example.com";
//         const pickupStatusHistory = [
//           ...(giveaway.giveawayProcessingDetails?.pickupDetails
//             ?.pickupStatusHistory || []),
//         ].map((item) => ({ ...item }));
//         const giveawayStatusHistory = [
//           ...(giveaway.giveawayStatusHistory || []),
//         ].map((item) => ({ ...item }));

//         const isPickupLeg =
//           effectiveAwbNumber.trim() ===
//           giveaway.giveawayProcessingDetails?.pickupDetails?.awbNumber
//             ?.toString()
//             .trim();
//         console.log(`Giveaway AWB Check - isPickupLeg: ${isPickupLeg}`);

//         const normalizedEvent = event?.trim().toLowerCase();

//         if (normalizedEvent === "pickup completed" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus":
//               "Pickup Completed",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Pickup Completed", timestamp: new Date() },
//             ],
//             status: "Pickup Completed from Seller",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Pickup Completed from Seller", timestamp: new Date() },
//             ],
//           };
//           await notifyPickupCompletedGiveaway(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (normalizedEvent === "reached at hub" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus":
//               "Reached At Hub",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//             status: "Reached At Hub",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Reached At Hub", timestamp: new Date() },
//             ],
//           };
//         } else if (normalizedEvent === "out for delivery" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus":
//               "Out for Delivery",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//             status: "Out for Delivery",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "Out for Delivery", timestamp: new Date() },
//             ],
//           };
//           await notifyOutForDeliveryGiveaway(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         } else if (normalizedEvent === "delivered" && isPickupLeg) {
//           updates = {
//             "giveawayProcessingDetails.pickupDetails.pickupStatus": "Delivered",
//             "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
//               ...pickupStatusHistory,
//               { status: "Delivered", timestamp: new Date() },
//             ],
//             status: "In KukuWarehouse",
//             giveawayStatusHistory: [
//               ...giveawayStatusHistory,
//               { status: "In KukuWarehouse", timestamp: new Date() },
//             ],
//           };
//           await notifyDeliveredKukuWarehouseGiveaway(
//             sellerEmail,
//             referenceId,
//             effectiveAwbNumber
//           );
//         }

//         if (Object.keys(updates).length > 0) {
//           console.log(
//             `Applying Giveaway updates for event: ${normalizedEvent}`
//           );
//           const updateResult = await Giveaway.findByIdAndUpdate(
//             referenceId,
//             { $set: updates },
//             { new: true }
//           );
//           console.log(
//             "Giveaway Update Successful - New status:",
//             updateResult.status
//           );
//           await sendOrderStatusNotification({
//             entityId: referenceId,
//             entityType: "Giveaway",
//             status: updateResult.status,
//             awbNumber: effectiveAwbNumber,
//           });
//           processed = true;
//           return res.status(200).json({
//             message: "Giveaway Webhook processed successfully",
//             referenceId,
//             event,
//           });
//         }
//       }
//     }

//     // ========================================
//     // 4. NOT FOUND
//     // ========================================
//     if (!processed) {
//       console.log(
//         "No matching Order, Kukuit, or Giveaway found for referenceId:",
//         referenceId
//       );
//       return res
//         .status(404)
//         .json({ message: "No matching Order, Kukuit, or Giveaway found" });
//     }
//   } catch (error) {
//     console.error("Webhook error:", error.message, error.stack);
//     res
//       .status(500)
//       .json({ message: "Webhook processing failed", error: error.message });
//   }
// });

// module.exports = router;














const express = require("express");
const router = express.Router();
const Order = require("../models/order");
const Kukuit = require("../models/kukuit");
const Giveaway = require("../models/Giveaway");

const {
  notifyPickupCompleted,
  notifyDeliveredKukuWarehouse,
  notifyOutForDelivery,
  notifyDeliveredToBuyer,
  notifyDeliveryToSeller,
  notifyOutForReverseDelivery,
  notifyRtoDelivered,

  // Reuse for Kukuit
  notifyPickupCompletedKukuit = notifyPickupCompleted,
  notifyDeliveredKukuWarehouseKukuit = notifyDeliveredKukuWarehouse,
  notifyOutForDeliveryKukuit = notifyOutForDelivery,

  // Reuse for Giveaway
  notifyPickupCompletedGiveaway = notifyPickupCompleted,
  notifyDeliveredKukuWarehouseGiveaway = notifyDeliveredKukuWarehouse,
  notifyOutForDeliveryGiveaway = notifyOutForDelivery,

  // Return Flow
  notifyReturnPickupCompleted,
  notifyReturnDeliveredToWarehouse,
  notifyReturnSellerDelivery, // Only called on FINAL delivery

  // Rented Return Flow (new)
  notifyRentedReturnPickupCompleted,
  notifyRentedReturnDeliveredToWarehouse,
  notifyRentedReturnSellerDelivery, // Only called on FINAL delivery
} = require("../utils/notificationService");
const {
  sendOrderStatusNotification,
} = require("../controllers/firebaseNotificationController");

require("dotenv").config();

router.post("/shipmentWebhook", async (req, res) => {
  console.log("Webhook Hit! Payload:", JSON.stringify(req.body, null, 2));
  try {
    const {
      event,
      customer_reference_number: referenceId,
      awbNumber = "",
      reference_no = "",
    } = req.body;
    const effectiveAwbNumber = awbNumber || reference_no;

    if (!referenceId || !effectiveAwbNumber) {
      console.error("Missing referenceId or AWB number in webhook payload");
      return res.status(400).json({
        message: "Invalid webhook payload: missing referenceId or AWB number",
      });
    }

    let updates = {};
    let processed = false;

    // ========================================
    // 1. HANDLE ORDER
    // ========================================
    const order = await Order.findById(referenceId)
      .populate({
        path: "products.product",
        populate: { path: "seller" },
      })
      .populate("buyer");

    if (order) {
      const sellerEmail =
        order.products[0]?.product?.seller?.email || "default@example.com";
      const buyerEmail = order.buyer?.email || "defaultbuyer@example.com";

      const pickupStatusHistory = [
        ...(order.processingDetails?.pickupDetails?.pickupStatusHistory || []),
      ].map((item) => ({ ...item }));
      const deliveryStatusHistory = [
        ...(order.processingDetails?.deliveryDetails?.deliveryStatusHistory ||
          []),
      ].map((item) => ({ ...item }));
      const returnStatusHistory = [
        ...(order.processingDetails?.returnDetails?.returnStatusHistory || []),
      ].map((item) => ({ ...item }));
      const qcRejectedHistory = [
        ...(order.processingDetails?.qcRejectedItemDetail
          ?.qcRejectedItemDetailHistory || []),
      ].map((item) => ({ ...item }));
      const orderStatusHistory = [...(order.orderStatusHistory || [])].map(
        (item) => ({ ...item })
      );

      // Return Processing Details
      const returnBuyerPickupHistory = [
        ...(order.returnProcessingDetails?.buyerPickup?.pickupStatusHistory ||
          []),
      ].map((item) => ({ ...item }));
      const returnSellerDeliveryHistory = [
        ...(order.returnProcessingDetails?.sellerDelivery
          ?.deliveryStatusHistory || []),
      ].map((item) => ({ ...item }));

      // Rented Return Processing Details (new)
      const rentedReturnBuyerPickupHistory = [
        ...(order.RentedReturnProcessingDetails?.buyerPickup?.pickupStatusHistory ||
          []),
      ].map((item) => ({ ...item }));
      const rentedReturnSellerDeliveryHistory = [
        ...(order.RentedReturnProcessingDetails?.sellerDelivery
          ?.deliveryStatusHistory || []),
      ].map((item) => ({ ...item }));

      const isLeg1 =
        effectiveAwbNumber.trim() ===
        order.processingDetails?.pickupDetails?.awbNumber?.toString().trim();
      const isLeg2 =
        effectiveAwbNumber.trim() ===
        order.processingDetails?.deliveryDetails?.trackingNumber
          ?.toString()
          .trim();
      const isReturn =
        effectiveAwbNumber.trim() ===
        order.processingDetails?.returnDetails?.trackingNumber
          ?.toString()
          .trim();
      const isQcReject =
        effectiveAwbNumber.trim() ===
        order.processingDetails?.qcRejectedItemDetail?.trackingNumber
          ?.toString()
          .trim();

      const isReturnBuyerPickup =
        effectiveAwbNumber.trim() ===
        order.returnProcessingDetails?.buyerPickup?.trackingNumber
          ?.toString()
          .trim();
      const isReturnSellerDelivery =
        effectiveAwbNumber.trim() ===
        order.returnProcessingDetails?.sellerDelivery?.trackingNumber
          ?.toString()
          .trim();

      // Rented Return AWB Checks (new)
      const isRentedReturnBuyerPickup =
        effectiveAwbNumber.trim() ===
        order.RentedReturnProcessingDetails?.buyerPickup?.trackingNumber
          ?.toString()
          .trim();
      const isRentedReturnSellerDelivery =
        effectiveAwbNumber.trim() ===
        order.RentedReturnProcessingDetails?.sellerDelivery?.trackingNumber
          ?.toString()
          .trim();

      console.log(
        `Order AWB Checks - isLeg1: ${isLeg1}, isLeg2: ${isLeg2}, isReturn: ${isReturn}, isQcReject: ${isQcReject}`
      );
      console.log(
        `Return AWB Checks - isReturnBuyerPickup: ${isReturnBuyerPickup}, isReturnSellerDelivery: ${isReturnSellerDelivery}`
      );
      console.log(
        `Rented Return AWB Checks - isRentedReturnBuyerPickup: ${isRentedReturnBuyerPickup}, isRentedReturnSellerDelivery: ${isRentedReturnSellerDelivery}`
      );

      const normalizedEvent = event?.trim().toLowerCase();

      // ===================== PICKUP COMPLETED =====================
      if (normalizedEvent === "pickup completed") {
        console.log("Order Event: Pickup Completed");
        if (isLeg1) {
          updates = {
            "processingDetails.pickupDetails.pickupStatus": "Pickup Completed",
            "processingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Pickup Completed", timestamp: new Date() },
            ],
            orderStatus: "Pickup Completed from Seller",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Pickup Completed from Seller", timestamp: new Date() },
            ],
          };
          await notifyPickupCompleted(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isLeg2) {
          updates = {
            "processingDetails.deliveryDetails.deliveryStatus":
              "Pickup Completed",
            "processingDetails.deliveryDetails.deliveryStatusHistory": [
              ...deliveryStatusHistory,
              { status: "Pickup Completed", timestamp: new Date() },
            ],
            orderStatus: "Pickup Completed from Kuku Warehouse",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Pickup Completed from Kuku Warehouse",
                timestamp: new Date(),
              },
            ],
          };
          await notifyPickupCompleted(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isQcReject) {
          updates = {
            "processingDetails.qcRejectedItemDetail.rejectedStatus":
              "Pickup Completed",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [
                ...qcRejectedHistory,
                { status: "Pickup Completed", timestamp: new Date() },
              ],
            orderStatus: "QC-Rejected Pickup Completed",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "QC-Rejected Pickup Completed", timestamp: new Date() },
            ],
          };
          await notifyPickupCompleted(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }
        // RETURN: Buyer Pickup
        else if (isReturnBuyerPickup) {
          updates = {
            "returnProcessingDetails.buyerPickup.pickupStatus": "Picked Up",
            "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...returnBuyerPickupHistory,
              {
                status: "Picked Up",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            "returnProcessingDetails.buyerPickup.pickedUpAt": new Date(),
            orderStatus: "Return Picked Up",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Return Picked Up", timestamp: new Date() },
            ],
          };
          await notifyReturnPickupCompleted(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }
        // RENTED RETURN: Buyer Pickup (new)
        else if (isRentedReturnBuyerPickup) {
          updates = {
            "RentedReturnProcessingDetails.buyerPickup.pickupStatus": "Picked Up",
            "RentedReturnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...rentedReturnBuyerPickupHistory,
              {
                status: "Picked Up",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            "RentedReturnProcessingDetails.buyerPickup.pickedUpAt": new Date(),
            orderStatus: "Rented Return Picked Up",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Rented Return Picked Up", timestamp: new Date() },
            ],
          };
          await notifyRentedReturnPickupCompleted(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }
        // RETURN: Seller Delivery (QC Fail) - Picked Up from Warehouse
        else if (isReturnSellerDelivery) {
          updates = {
            "returnProcessingDetails.sellerDelivery.deliveryStatus":
              "Picked Up",
            "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...returnSellerDeliveryHistory,
              {
                status: "Picked Up",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Return Picked Up from Warehouse",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Return Picked Up from Warehouse",
                timestamp: new Date(),
              },
            ],
          };
          // NO NOTIFICATION HERE — WAIT FOR FINAL DELIVERY
        }
        // RENTED RETURN: Seller Delivery (QC Fail) - Picked Up from Warehouse (new)
        else if (isRentedReturnSellerDelivery) {
          updates = {
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatus":
              "Picked Up",
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...rentedReturnSellerDeliveryHistory,
              {
                status: "Picked Up",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Rented Return Picked Up from Warehouse",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Rented Return Picked Up from Warehouse",
                timestamp: new Date(),
              },
            ],
          };
          // NO NOTIFICATION HERE — WAIT FOR FINAL DELIVERY
        }
      }

      // ===================== REACHED AT HUB =====================
      else if (normalizedEvent === "reached at hub") {
        console.log("Order Event: Reached At Hub");
        if (isLeg1) {
          updates = {
            "processingDetails.pickupDetails.pickupStatus": "Reached At Hub",
            "processingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Reached At Hub", timestamp: new Date() },
            ],
            orderStatus: "Reached At Hub",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Reached At Hub", timestamp: new Date() },
            ],
          };
        } else if (isLeg2) {
          updates = {
            "processingDetails.deliveryDetails.deliveryStatus":
              "Reached At Hub",
            "processingDetails.deliveryDetails.deliveryStatusHistory": [
              ...deliveryStatusHistory,
              { status: "Reached At Hub", timestamp: new Date() },
            ],
            orderStatus: "Reached At Hub",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Reached At Hub", timestamp: new Date() },
            ],
          };
        } else if (isQcReject) {
          updates = {
            "processingDetails.qcRejectedItemDetail.rejectedStatus":
              "Reached At Hub",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [
                ...qcRejectedHistory,
                { status: "Reached At Hub", timestamp: new Date() },
              ],
            orderStatus: "QC-Rejected Reached At Hub",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "QC-Rejected Reached At Hub", timestamp: new Date() },
            ],
          };
        } else if (isReturnBuyerPickup) {
          updates = {
            "returnProcessingDetails.buyerPickup.pickupStatus": "In Transit",
            "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...returnBuyerPickupHistory,
              {
                status: "In Transit",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Return In Transit to Warehouse",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Return In Transit to Warehouse",
                timestamp: new Date(),
              },
            ],
          };
        } else if (isRentedReturnBuyerPickup) {
          updates = {
            "RentedReturnProcessingDetails.buyerPickup.pickupStatus": "In Transit",
            "RentedReturnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...rentedReturnBuyerPickupHistory,
              {
                status: "In Transit",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Rented Return In Transit to Warehouse",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Rented Return In Transit to Warehouse",
                timestamp: new Date(),
              },
            ],
          };
        } else if (isReturnSellerDelivery) {
          updates = {
            "returnProcessingDetails.sellerDelivery.deliveryStatus":
              "In Transit",
            "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...returnSellerDeliveryHistory,
              {
                status: "In Transit",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Return In Transit to Seller",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Return In Transit to Seller", timestamp: new Date() },
            ],
          };
        } else if (isRentedReturnSellerDelivery) {
          updates = {
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatus":
              "In Transit",
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...rentedReturnSellerDeliveryHistory,
              {
                status: "In Transit",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Rented Return In Transit to Seller",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Rented Return In Transit to Seller", timestamp: new Date() },
            ],
          };
        }
      }

      // ===================== INSCAN AT HUB =====================
      else if (normalizedEvent === "inscan at hub") {
        console.log("Order Event: Inscan At Hub");
        if (isLeg2) {
          updates = {
            "processingDetails.deliveryDetails.deliveryStatus": "Inscan At Hub",
            "processingDetails.deliveryDetails.deliveryStatusHistory": [
              ...deliveryStatusHistory,
              { status: "Inscan At Hub", timestamp: new Date() },
            ],
            orderStatus: "In-Scan at Hub",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "In-Scan at Hub", timestamp: new Date() },
            ],
          };
        } else if (isQcReject) {
          updates = {
            "processingDetails.qcRejectedItemDetail.rejectedStatus":
              "Inscan At Hub",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [
                ...qcRejectedHistory,
                { status: "Inscan At Hub", timestamp: new Date() },
              ],
            orderStatus: "QC-Rejected In-Scan at Hub",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "QC-Rejected In-Scan at Hub", timestamp: new Date() },
            ],
          };
        } else if (isReturnBuyerPickup || isReturnSellerDelivery) {
          const targetField = isReturnBuyerPickup
            ? "returnProcessingDetails.buyerPickup"
            : "returnProcessingDetails.sellerDelivery";
          const targetHistory = isReturnBuyerPickup
            ? returnBuyerPickupHistory
            : returnSellerDeliveryHistory;
          const statusKey = isReturnBuyerPickup
            ? "pickupStatus"
            : "deliveryStatus";
          const statusHistoryKey = isReturnBuyerPickup
            ? "pickupStatusHistory"
            : "deliveryStatusHistory";

          updates = {
            [`${targetField}.${statusKey}`]: "Inscan At Hub",
            [`${targetField}.${statusHistoryKey}`]: [
              ...targetHistory,
              {
                status: "Inscan At Hub",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: `${
              isReturnBuyerPickup ? "Return" : "Return QC-Rejected"
            } In-Scan at Hub`,
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: `${
                  isReturnBuyerPickup ? "Return" : "Return QC-Rejected"
                } In-Scan at Hub`,
                timestamp: new Date(),
              },
            ],
          };
        } else if (isRentedReturnBuyerPickup || isRentedReturnSellerDelivery) {
          const targetField = isRentedReturnBuyerPickup
            ? "RentedReturnProcessingDetails.buyerPickup"
            : "RentedReturnProcessingDetails.sellerDelivery";
          const targetHistory = isRentedReturnBuyerPickup
            ? rentedReturnBuyerPickupHistory
            : rentedReturnSellerDeliveryHistory;
          const statusKey = isRentedReturnBuyerPickup
            ? "pickupStatus"
            : "deliveryStatus";
          const statusHistoryKey = isRentedReturnBuyerPickup
            ? "pickupStatusHistory"
            : "deliveryStatusHistory";

          updates = {
            [`${targetField}.${statusKey}`]: "Inscan At Hub",
            [`${targetField}.${statusHistoryKey}`]: [
              ...targetHistory,
              {
                status: "Inscan At Hub",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: `${
              isRentedReturnBuyerPickup ? "Rented Return" : "Rented Return QC-Rejected"
            } In-Scan at Hub`,
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: `${
                  isRentedReturnBuyerPickup ? "Rented Return" : "Rented Return QC-Rejected"
                } In-Scan at Hub`,
                timestamp: new Date(),
              },
            ],
          };
        }
      }

      // ===================== OUT FOR DELIVERY =====================
      else if (normalizedEvent === "out for delivery") {
        console.log("Order Event: Out For Delivery");
        if (isLeg1) {
          updates = {
            "processingDetails.pickupDetails.pickupStatus": "Out For Delivery",
            "processingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Out For Delivery", timestamp: new Date() },
            ],
            orderStatus: "Out for Delivery from Jeebly",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Out for Delivery from Jeebly", timestamp: new Date() },
            ],
          };
          await notifyOutForDelivery(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isLeg2) {
          updates = {
            "processingDetails.deliveryDetails.deliveryStatus":
              "Out For Delivery",
            "processingDetails.deliveryDetails.deliveryStatusHistory": [
              ...deliveryStatusHistory,
              { status: "Out For Delivery", timestamp: new Date() },
            ],
            orderStatus: "Out for Delivery from Jeebly",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Out for Delivery from Jeebly", timestamp: new Date() },
            ],
          };
          await notifyOutForDelivery(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isQcReject) {
          updates = {
            "processingDetails.qcRejectedItemDetail.rejectedStatus":
              "Out For Delivery",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [
                ...qcRejectedHistory,
                { status: "Out For Delivery", timestamp: new Date() },
              ],
            orderStatus: "QC-Rejected Out For Delivery",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "QC-Rejected Out For Delivery", timestamp: new Date() },
            ],
          };
          await notifyOutForDelivery(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isReturnBuyerPickup) {
          updates = {
            "returnProcessingDetails.buyerPickup.pickupStatus":
              "Out for Delivery",
            "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...returnBuyerPickupHistory,
              {
                status: "Out for Delivery",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Return Out for Delivery to Warehouse",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Return Out for Delivery to Warehouse",
                timestamp: new Date(),
              },
            ],
          };
          await notifyOutForReverseDelivery(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isRentedReturnBuyerPickup) {
          updates = {
            "RentedReturnProcessingDetails.buyerPickup.pickupStatus":
              "Out for Delivery",
            "RentedReturnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...rentedReturnBuyerPickupHistory,
              {
                status: "Out for Delivery",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Rented Return Out for Delivery to Warehouse",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Rented Return Out for Delivery to Warehouse",
                timestamp: new Date(),
              },
            ],
          };
          await notifyOutForReverseDelivery(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isReturnSellerDelivery) {
          updates = {
            "returnProcessingDetails.sellerDelivery.deliveryStatus":
              "Out for Delivery",
            "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...returnSellerDeliveryHistory,
              {
                status: "Out for Delivery",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Return Out for Delivery to Seller",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Return Out for Delivery to Seller",
                timestamp: new Date(),
              },
            ],
          };
          // NO NOTIFICATION HERE — WAIT FOR DELIVERED
        } else if (isRentedReturnSellerDelivery) {
          updates = {
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatus":
              "Out for Delivery",
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...rentedReturnSellerDeliveryHistory,
              {
                status: "Out for Delivery",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Rented Return Out for Delivery to Seller",
            orderStatusHistory: [
              ...orderStatusHistory,
              {
                status: "Rented Return Out for Delivery to Seller",
                timestamp: new Date(),
              },
            ],
          };
          // NO NOTIFICATION HERE — WAIT FOR DELIVERED
        }
      }

      // ===================== DELIVERED =====================
      else if (normalizedEvent === "delivered") {
        console.log("Order Event: Delivered");
        if (isLeg1) {
          updates = {
            "processingDetails.pickupDetails.pickupStatus": "Delivered",
            "processingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Delivered", timestamp: new Date() },
            ],
            orderStatus: "In KukuWarehouse",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "In KukuWarehouse", timestamp: new Date() },
            ],
          };
          await notifyDeliveredKukuWarehouse(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isLeg2) {
          updates = {
            "processingDetails.deliveryDetails.deliveryStatus": "Delivered",
            "processingDetails.deliveryDetails.deliveryStatusHistory": [
              ...deliveryStatusHistory,
              { status: "Delivered", timestamp: new Date() },
            ],
            orderStatus: "Delivered",
            statusUpdatedAt: new Date(),
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Delivered", timestamp: new Date() },
            ],
          };
          await notifyDeliveredToBuyer(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
          await notifyDeliveryToSeller(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isQcReject) {
          updates = {
            "processingDetails.qcRejectedItemDetail.rejectedStatus":
              "Delivered",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [
                ...qcRejectedHistory,
                { status: "Delivered", timestamp: new Date() },
              ],
            orderStatus: "QC-Rejected Delivered",
            statusUpdatedAt: new Date(),
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "QC-Rejected Delivered", timestamp: new Date() },
            ],
          };
          await notifyDeliveredKukuWarehouse(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }
        // RETURN: Delivered to Warehouse
        else if (isReturnBuyerPickup) {
          updates = {
            "returnProcessingDetails.buyerPickup.pickupStatus":
              "Delivered to Warehouse",
            "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...returnBuyerPickupHistory,
              {
                status: "Delivered to Warehouse",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Return In KukuWarehouse",
            statusUpdatedAt: new Date(),
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Return In KukuWarehouse", timestamp: new Date() },
            ],
          };
          await notifyReturnDeliveredToWarehouse(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }
        // RENTED RETURN: Delivered to Warehouse (new)
        else if (isRentedReturnBuyerPickup) {
          updates = {
            "RentedReturnProcessingDetails.buyerPickup.pickupStatus":
              "Delivered to Warehouse",
            "RentedReturnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...rentedReturnBuyerPickupHistory,
              {
                status: "Delivered to Warehouse",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            orderStatus: "Rented Return In KukuWarehouse",
            statusUpdatedAt: new Date(),
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Rented Return In KukuWarehouse", timestamp: new Date() },
            ],
          };
          await notifyRentedReturnDeliveredToWarehouse(
            buyerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }
        // RETURN: Delivered to Seller (FINAL)
        else if (isReturnSellerDelivery) {
          updates = {
            "returnProcessingDetails.sellerDelivery.deliveryStatus":
              "Delivered to Seller",
            "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...returnSellerDeliveryHistory,
              {
                status: "Delivered to Seller",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            "returnProcessingDetails.sellerDelivery.deliveredAt": new Date(),
            orderStatus: "Return Delivered to Seller",
            statusUpdatedAt: new Date(),
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Return Delivered to Seller", timestamp: new Date() },
            ],
          };
          await notifyReturnSellerDelivery(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          ); // ONLY HERE
        }
        // RENTED RETURN: Delivered to Seller (FINAL) (new)
        else if (isRentedReturnSellerDelivery) {
          updates = {
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatus":
              "Delivered to Seller",
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...rentedReturnSellerDeliveryHistory,
              {
                status: "Delivered to Seller",
                timestamp: new Date(),
                updatedBy: null,
                notes: "",
              },
            ],
            "RentedReturnProcessingDetails.sellerDelivery.deliveredAt": new Date(),
            orderStatus: "Rented Return Delivered to Seller",
            statusUpdatedAt: new Date(),
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Rented Return Delivered to Seller", timestamp: new Date() },
            ],
          };
          await notifyRentedReturnSellerDelivery(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          ); // ONLY HERE
        }
      }

      // ===================== RTO & RTO DELIVERED =====================
      else if (normalizedEvent === "rto") {
        console.log("Order Event: RTO");
        if (isReturn) {
          updates = {
            "processingDetails.returnDetails.returnStatus": "Return Picked Up",
            "processingDetails.returnDetails.returnStatusHistory": [
              ...returnStatusHistory,
              { status: "Return Picked Up", timestamp: new Date() },
            ],
            orderStatus: "Return Picked Up",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Return Picked Up", timestamp: new Date() },
            ],
          };
          await notifyOutForReverseDelivery(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (isQcReject) {
          updates = {
            "processingDetails.qcRejectedItemDetail.rejectedStatus": "RTO",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [...qcRejectedHistory, { status: "RTO", timestamp: new Date() }],
            orderStatus: "QC-Rejected RTO",
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "QC-Rejected RTO", timestamp: new Date() },
            ],
          };
          await notifyOutForReverseDelivery(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }
      } else if (normalizedEvent === "rto delivered") {
        console.log("Order Event: RTO Delivered");
        if (isReturn) {
          updates = {
            "processingDetails.returnDetails.returnStatus": "Return Delivered",
            "processingDetails.returnDetails.returnStatusHistory": [
              ...returnStatusHistory,
              { status: "Return Delivered", timestamp: new Date() },
            ],
            orderStatus: "Return Delivered",
            statusUpdatedAt: new Date(),
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "Return Delivered", timestamp: new Date() },
            ],
          };
          await notifyRtoDelivered(
            sellerEmail,
            referenceId,
            effectiveAwbNumber,
            order.processingDetails.qualityChecklist.rejectionReason
          );
        } else if (isQcReject) {
          updates = {
            "processingDetails.qcRejectedItemDetail.rejectedStatus":
              "RTO Delivered",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [
                ...qcRejectedHistory,
                { status: "RTO Delivered", timestamp: new Date() },
              ],
            orderStatus: "QC-Rejected RTO Delivered",
            statusUpdatedAt: new Date(),
            orderStatusHistory: [
              ...orderStatusHistory,
              { status: "QC-Rejected RTO Delivered", timestamp: new Date() },
            ],
          };
          await notifyRtoDelivered(
            sellerEmail,
            referenceId,
            effectiveAwbNumber,
            order.processingDetails.qualityChecklist.rejectionReason
          );
        }
      }

      // APPLY ORDER UPDATES
      if (Object.keys(updates).length > 0) {
        console.log(`Applying Order updates for event: ${normalizedEvent}`);
        const updateResult = await Order.findByIdAndUpdate(
          referenceId,
          { $set: updates },
          { new: true }
        );
        console.log(
          "Order Update Successful - New orderStatus:",
          updateResult.orderStatus
        );

        try {
          console.log(
            `Webhook: Triggering admin notification for status: ${updateResult.orderStatus}`
          );
          await sendOrderStatusNotification({
            // orderId: referenceId,
            // status: updateResult.orderStatus,
            entityId: referenceId,
            entityType: "Order",
            status: updateResult.orderStatus,
            awbNumber: effectiveAwbNumber,
          });
        } catch (notifError) {
          console.error("Webhook notification failed:", notifError);
        }

        processed = true;
        return res.status(200).json({
          message: "Order Webhook processed successfully",
          referenceId,
          event,
        });
      }
    }

    // ========================================
    // 2. HANDLE KUKUIT
    // ========================================
    if (!processed) {
      const kukuit = await Kukuit.findById(referenceId).populate("seller");
      if (kukuit) {
        const sellerEmail = kukuit.seller?.email || "default@example.com";
        const pickupStatusHistory = [
          ...(kukuit.kukuitProcessingDetails?.pickupDetails
            ?.pickupStatusHistory || []),
        ].map((item) => ({ ...item }));
        const kukuitStatusHistory = [...(kukuit.kukuitStatusHistory || [])].map(
          (item) => ({ ...item })
        );

        const isPickupLeg =
          effectiveAwbNumber.trim() ===
          kukuit.kukuitProcessingDetails?.pickupDetails?.awbNumber
            ?.toString()
            .trim();
        console.log(`Kukuit AWB Check - isPickupLeg: ${isPickupLeg}`);

        const normalizedEvent = event?.trim().toLowerCase();

        if (normalizedEvent === "pickup completed" && isPickupLeg) {
          updates = {
            "kukuitProcessingDetails.pickupDetails.pickupStatus":
              "Pickup Completed",
            "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Pickup Completed", timestamp: new Date() },
            ],
            status: "Pickup Completed from Seller",
            kukuitStatusHistory: [
              ...kukuitStatusHistory,
              { status: "Pickup Completed from Seller", timestamp: new Date() },
            ],
          };
          await notifyPickupCompletedKukuit(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (normalizedEvent === "reached at hub" && isPickupLeg) {
          updates = {
            "kukuitProcessingDetails.pickupDetails.pickupStatus":
              "Reached At Hub",
            "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Reached At Hub", timestamp: new Date() },
            ],
            status: "Reached At Hub",
            kukuitStatusHistory: [
              ...kukuitStatusHistory,
              { status: "Reached At Hub", timestamp: new Date() },
            ],
          };
        } else if (normalizedEvent === "out for delivery" && isPickupLeg) {
          updates = {
            "kukuitProcessingDetails.pickupDetails.pickupStatus":
              "Out for Delivery",
            "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Out for Delivery", timestamp: new Date() },
            ],
            status: "Out for Delivery",
            kukuitStatusHistory: [
              ...kukuitStatusHistory,
              { status: "Out for Delivery", timestamp: new Date() },
            ],
          };
          await notifyOutForDeliveryKukuit(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (normalizedEvent === "delivered" && isPickupLeg) {
          updates = {
            "kukuitProcessingDetails.pickupDetails.pickupStatus": "Delivered",
            "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Delivered", timestamp: new Date() },
            ],
            status: "In KukuWarehouse",
            kukuitStatusHistory: [
              ...kukuitStatusHistory,
              { status: "In KukuWarehouse", timestamp: new Date() },
            ],
          };
          await notifyDeliveredKukuWarehouseKukuit(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }

        if (Object.keys(updates).length > 0) {
          console.log(`Applying Kukuit updates for event: ${normalizedEvent}`);
          const updateResult = await Kukuit.findByIdAndUpdate(
            referenceId,
            { $set: updates },
            { new: true }
          );
          console.log(
            "Kukuit Update Successful - New status:",
            updateResult.status
          );
          await sendOrderStatusNotification({
            entityId: referenceId,
            entityType: "Kukuit",
            status: updateResult.status,
            awbNumber: effectiveAwbNumber,
          });
          processed = true;
          return res.status(200).json({
            message: "Kukuit Webhook processed successfully",
            referenceId,
            event,
          });
        }
      }
    }

    // ========================================
    // 3. HANDLE GIVEAWAY
    // ========================================
    if (!processed) {
      const giveaway = await Giveaway.findById(referenceId).populate("seller");
      if (giveaway) {
        const sellerEmail = giveaway.seller?.email || "default@example.com";
        const pickupStatusHistory = [
          ...(giveaway.giveawayProcessingDetails?.pickupDetails
            ?.pickupStatusHistory || []),
        ].map((item) => ({ ...item }));
        const giveawayStatusHistory = [
          ...(giveaway.giveawayStatusHistory || []),
        ].map((item) => ({ ...item }));

        const isPickupLeg =
          effectiveAwbNumber.trim() ===
          giveaway.giveawayProcessingDetails?.pickupDetails?.awbNumber
            ?.toString()
            .trim();
        console.log(`Giveaway AWB Check - isPickupLeg: ${isPickupLeg}`);

        const normalizedEvent = event?.trim().toLowerCase();

        if (normalizedEvent === "pickup completed" && isPickupLeg) {
          updates = {
            "giveawayProcessingDetails.pickupDetails.pickupStatus":
              "Pickup Completed",
            "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Pickup Completed", timestamp: new Date() },
            ],
            status: "Pickup Completed from Seller",
            giveawayStatusHistory: [
              ...giveawayStatusHistory,
              { status: "Pickup Completed from Seller", timestamp: new Date() },
            ],
          };
          await notifyPickupCompletedGiveaway(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (normalizedEvent === "reached at hub" && isPickupLeg) {
          updates = {
            "giveawayProcessingDetails.pickupDetails.pickupStatus":
              "Reached At Hub",
            "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Reached At Hub", timestamp: new Date() },
            ],
            status: "Reached At Hub",
            giveawayStatusHistory: [
              ...giveawayStatusHistory,
              { status: "Reached At Hub", timestamp: new Date() },
            ],
          };
        } else if (normalizedEvent === "out for delivery" && isPickupLeg) {
          updates = {
            "giveawayProcessingDetails.pickupDetails.pickupStatus":
              "Out for Delivery",
            "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Out for Delivery", timestamp: new Date() },
            ],
            status: "Out for Delivery",
            giveawayStatusHistory: [
              ...giveawayStatusHistory,
              { status: "Out for Delivery", timestamp: new Date() },
            ],
          };
          await notifyOutForDeliveryGiveaway(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        } else if (normalizedEvent === "delivered" && isPickupLeg) {
          updates = {
            "giveawayProcessingDetails.pickupDetails.pickupStatus": "Delivered",
            "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
              ...pickupStatusHistory,
              { status: "Delivered", timestamp: new Date() },
            ],
            status: "In KukuWarehouse",
            giveawayStatusHistory: [
              ...giveawayStatusHistory,
              { status: "In KukuWarehouse", timestamp: new Date() },
            ],
          };
          await notifyDeliveredKukuWarehouseGiveaway(
            sellerEmail,
            referenceId,
            effectiveAwbNumber
          );
        }

        if (Object.keys(updates).length > 0) {
          console.log(
            `Applying Giveaway updates for event: ${normalizedEvent}`
          );
          const updateResult = await Giveaway.findByIdAndUpdate(
            referenceId,
            { $set: updates },
            { new: true }
          );
          console.log(
            "Giveaway Update Successful - New status:",
            updateResult.status
          );
          await sendOrderStatusNotification({
            entityId: referenceId,
            entityType: "Giveaway",
            status: updateResult.status,
            awbNumber: effectiveAwbNumber,
          });
          processed = true;
          return res.status(200).json({
            message: "Giveaway Webhook processed successfully",
            referenceId,
            event,
          });
        }
      }
    }

    // ========================================
    // 4. NOT FOUND
    // ========================================
    if (!processed) {
      console.log(
        "No matching Order, Kukuit, or Giveaway found for referenceId:",
        referenceId
      );
      return res
        .status(404)
        .json({ message: "No matching Order, Kukuit, or Giveaway found" });
    }
  } catch (error) {
    console.error("Webhook error:", error.message, error.stack);
    res
      .status(500)
      .json({ message: "Webhook processing failed", error: error.message });
  }
});

module.exports = router;