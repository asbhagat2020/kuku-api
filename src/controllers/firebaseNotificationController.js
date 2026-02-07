// // // src/controllers/firebaseNotificationController.js

// // import Notification from "../models/adminNotification.js";
// // import Admin from "../models/admin.js";
// // import { sendPushNotification } from "../services/firebaseNotificationService.js";

// // export const sendOrderStatusNotification = async ({ orderId, status }) => {
// //   try {
// //     let title, body;
// //     switch (status) {
// //       case "Pending":
// //         title = "New Order Placed";
// //         body = `A new order ${orderId} has been placed and is pending confirmation.`;
// //         break;
// //       case "Confirmed":
// //         title = "Order Confirmed";
// //         body = `Order ${orderId} has been confirmed and payment received.`;
// //         break;
// //       case "Customer Care":
// //         title = "Customer Care Assigned";
// //         body = `Order ${orderId} has been assigned to customer care for review.`;
// //         break;
// //       case "Assigned to Pickup":
// //         title = "Pickup Agent Assigned";
// //         body = `Pickup agent has been assigned for order ${orderId}.`;
// //         break;
// //       case "Assigned to Quality check":
// //         title = "Quality Check Assigned";
// //         body = `Quality check has been assigned for order ${orderId}.`;
// //         break;
// //       case "Out for delivery":
// //         title = "Out for Delivery";
// //         body = `Order ${orderId} is now out for delivery.`;
// //         break;
// //       case "Quality check Done":
// //         title = "Quality Check Completed";
// //         body = `Quality check has been completed for order ${orderId}.`;
// //         break;
// //       case "Packed":
// //         title = "Order Packed";
// //         body = `Order ${orderId} has been packed and is ready for shipment.`;
// //         break;
// //       case "Picked":
// //         title = "Order Picked Up";
// //         body = `Order ${orderId} has been picked up by the agent.`;
// //         break;
// //       case "In Transit":
// //         title = "In Transit";
// //         body = `Order ${orderId} is in transit to the next hub.`;
// //         break;
// //       case "In KukuWarehouse":
// //         title = "Arrived at Kuku Warehouse";
// //         body = `Order ${orderId} has arrived at Kuku Warehouse.`;
// //         break;
// //       case "Delivered":
// //         title = "Order Delivered";
// //         body = `Order ${orderId} has been successfully delivered!`;
// //         break;
// //       case "Rented Return Scheduled":
// //         title = "Rented Return Scheduled";
// //         body = `Return for rental order ${orderId} has been scheduled.`;
// //         break;
// //       case "Rented Return Delivered":
// //         title = "Rented Return Delivered";
// //         body = `Rented return for order ${orderId} has been delivered.`;
// //         break;
// //       case "Return Picked Up":
// //         title = "Return Picked Up";
// //         body = `Return pickup completed for order ${orderId}.`;
// //         break;
// //       case "Returned":
// //         title = "Order Returned";
// //         body = `Order ${orderId} has been fully returned.`;
// //         break;
// //       case "Cancelled":
// //         title = "Order Cancelled";
// //         body = `Order ${orderId} has been cancelled.`;
// //         break;
// //       case "Rejected":
// //         title = "Order Rejected";
// //         body = `Order ${orderId} has been rejected.`;
// //         break;
// //       case "Pickup Scheduled":
// //         title = "Pickup Scheduled";
// //         body = `Pickup has been scheduled for order ${orderId}.`;
// //         break;
// //       case "Pickup Scheduled For Delivery":
// //         title = "Pickup Scheduled for Delivery";
// //         body = `Pickup for delivery scheduled for order ${orderId}.`;
// //         break;
// //       case "Pickup Completed":
// //         title = "Pickup Completed";
// //         body = `Pickup process completed for order ${orderId}.`;
// //         break;
// //       case "Pickup Completed from Seller":
// //         title = "Pickup from Seller Completed";
// //         body = `Pickup from seller completed for order ${orderId}.`;
// //         break;
// //       case "Pickup Completed from Kuku Warehouse":
// //         title = "Pickup from Warehouse Completed";
// //         body = `Pickup from Kuku Warehouse completed for order ${orderId}.`;
// //         break;
// //       case "Not Picked Up":
// //         title = "Not Picked Up";
// //         body = `Order ${orderId} could not be picked up.`;
// //         break;
// //       case "Inscan At Hub":
// //         title = "In-Scan at Hub";
// //         body = `Order ${orderId} in-scanned at hub.`;
// //         break;
// //       case "In-Scan at Hub":
// //         title = "In-Scan at Hub";
// //         body = `Order ${orderId} in-scanned at hub.`;
// //         break;
// //       case "Out For Delivery":
// //         title = "Out for Delivery";
// //         body = `Order ${orderId} is out for delivery.`;
// //         break;
// //       case "Out for Delivery from Jeebly":
// //         title = "Out for Delivery from Jeebly";
// //         body = `Order ${orderId} out for delivery via Jeebly.`;
// //         break;
// //       case "Undelivered":
// //         title = "Undelivered";
// //         body = `Order ${orderId} marked as undelivered.`;
// //         break;
// //       case "On-Hold":
// //         title = "Order On Hold";
// //         body = `Order ${orderId} has been placed on hold.`;
// //         break;
// //       case "Reached At Hub":
// //         title = "Reached at Hub";
// //         body = `Order ${orderId} has reached the hub.`;
// //         break;
// //       case "RTO":
// //         title = "RTO Initiated";
// //         body = `Return to Origin (RTO) initiated for order ${orderId}.`;
// //         break;
// //       case "RTO Delivered":
// //         title = "RTO Delivered";
// //         body = `RTO delivery completed for order ${orderId}.`;
// //         break;
// //       case "Order Updated":
// //         title = "Order Updated";
// //         body = `Order ${orderId} details have been updated.`;
// //         break;
// //       case "Rescheduled":
// //         title = "Delivery Rescheduled";
// //         body = `Delivery rescheduled for order ${orderId}.`;
// //         break;
// //       case "QC-Rejected Pickup Scheduled":
// //         title = "QC-Rejected Pickup Scheduled";
// //         body = `Pickup scheduled for QC-rejected order ${orderId}.`;
// //         break;
// //       case "QC-Rejected Pickup Completed":
// //         title = "QC-Rejected Pickup Completed";
// //         body = `QC-rejected pickup completed for order ${orderId}.`;
// //         break;
// //       case "QC-Rejected RTO":
// //         title = "QC-Rejected RTO";
// //         body = `RTO initiated for QC-rejected order ${orderId}.`;
// //         break;
// //       case "QC-Rejected RTO Delivered":
// //         title = "QC-Rejected RTO Delivered";
// //         body = `QC-rejected RTO delivered for order ${orderId}.`;
// //         break;
// //       case "Rejected Return Scheduled":
// //         title = "Rejected Return Scheduled";
// //         body = `Return scheduled for rejected order ${orderId}.`;
// //         break;
// //       case "Rejected Pickup Completed":
// //         title = "Rejected Pickup Completed";
// //         body = `Pickup completed for rejected order ${orderId}.`;
// //         break;
// //       case "Rejected Out For Delivery":
// //         title = "Rejected Out for Delivery";
// //         body = `Rejected order ${orderId} out for delivery.`;
// //         break;
// //       case "Rejected Return Delivered":
// //         title = "Rejected Return Delivered";
// //         body = `Rejected return delivered for order ${orderId}.`;
// //         break;
// //       case "Buyer Wanted Return Item":
// //         title = "Buyer Return Requested";
// //         body = `Buyer has requested return for order ${orderId}.`;
// //         break;
// //       default:
// //         title = "Order Status Updated";
// //         body = `Order ${orderId} status has been updated to ${status}.`;
// //     }

// //     // Baaki code same – admins find karo, Notification create karo, aur push bhejo
// //     const admins = await Admin.find({
// //       fcmToken: { $exists: true, $ne: null },
// //       permissions: "Orders",
// //     });

// //     if (!admins.length) {
// //       console.log("No admins for notification");
// //       return;
// //     }

// //     for (const admin of admins) {
// //       await Notification.create({
// //         adminId: admin._id,
// //         title,
// //         body,
// //         orderId: orderId, // For reference
// //       });

// //       // Push notification bhejo (data field add kar de agar frontend mein orderId chahiye)
// //       await sendPushNotification(admin.fcmToken, title, body);
// //     }

// //     console.log(`✅ Notifications sent for order ${orderId} - Status: ${status}`);
// //   } catch (error) {
// //     console.error("Notification error:", error);
// //   }
// // };

// // src/controllers/firebaseNotificationController.js

// import Notification from "../models/adminNotification.js";
// import Admin from "../models/admin.js";
// import { sendPushNotification } from "../services/firebaseNotificationService.js";
// import Order from "../models/order.js";

// export const sendOrderStatusNotification = async ({ orderId, status }) => {
//   let awbNumber = ""; // Default to avoid error

//   try {
//     let title, body;
//     switch (status) {
//       case "Pending":
//         title = "New Order Placed";
//         body = `A new order ${orderId} has been placed and is pending confirmation.`;
//         break;
//       case "Confirmed":
//         title = "Order Confirmed";
//         body = `Order ${orderId} has been confirmed and payment received.`;
//         break;
//       case "Customer Care":
//         title = "Customer Care Assigned";
//         body = `Order ${orderId} has been assigned to customer care for review.`;
//         break;
//       case "Assigned to Pickup":
//         title = "Pickup Agent Assigned";
//         body = `Pickup agent has been assigned for order ${orderId}.`;
//         break;
//       case "Assigned to Quality check":
//         title = "Quality Check Assigned";
//         body = `Quality check has been assigned for order ${orderId}.`;
//         break;
//       case "Out for delivery":
//         title = "Out for Delivery";
//         body = `Order ${orderId} is now out for delivery.`;
//         break;
//       case "Quality check Done":
//         title = "Quality Check Completed";
//         body = `Quality check has been completed for order ${orderId}.`;
//         break;
//       case "Packed":
//         title = "Order Packed";
//         body = `Order ${orderId} has been packed and is ready for shipment.`;
//         break;
//       case "Picked":
//         title = "Order Picked Up";
//         body = `Order ${orderId} has been picked up by the agent.`;
//         break;
//       case "In Transit":
//         title = "In Transit";
//         body = `Order ${orderId} is in transit to the next hub.`;
//         break;
//       case "In KukuWarehouse":
//         title = "Arrived at Kuku Warehouse";
//         body = `Order ${orderId} has arrived at Kuku Warehouse.`;
//         break;
//       case "Delivered":
//         title = "Order Delivered";
//         body = `Order ${orderId} has been successfully delivered!`;
//         break;
//       case "Rented Return Scheduled":
//         title = "Rented Return Scheduled";
//         body = `Return for rental order ${orderId} has been scheduled.`;
//         break;
//       case "Rented Return Delivered":
//         title = "Rented Return Delivered";
//         body = `Rented return for order ${orderId} has been delivered.`;
//         break;
//       case "Return Picked Up":
//         title = "Return Picked Up";
//         body = `Return pickup completed for order ${orderId}.`;
//         break;
//       case "Returned":
//         title = "Order Returned";
//         body = `Order ${orderId} has been fully returned.`;
//         break;
//       case "Cancelled":
//         title = "Order Cancelled";
//         body = `Order ${orderId} has been cancelled.`;
//         break;
//       case "Rejected":
//         title = "Order Rejected";
//         body = `Order ${orderId} has been rejected.`;
//         break;
//       case "Pickup Scheduled":
//         title = "Pickup Scheduled";
//         body = `Pickup has been scheduled for order ${orderId}.`;
//         break;
//       case "Pickup Scheduled For Delivery":
//         title = "Pickup Scheduled for Delivery";
//         body = `Pickup for delivery scheduled for order ${orderId}.`;
//         break;
//       case "Pickup Completed":
//         title = "Pickup Completed";
//         body = `Pickup process completed for order ${orderId}.`;
//         break;
//       case "Pickup Completed from Seller":
//         title = "Pickup from Seller Completed";
//         body = `Pickup from seller completed for order ${orderId}.`;
//         break;
//       case "Pickup Completed from Kuku Warehouse":
//         title = "Pickup from Warehouse Completed";
//         body = `Pickup from Kuku Warehouse completed for order ${orderId}.`;
//         break;
//       case "Not Picked Up":
//         title = "Not Picked Up";
//         body = `Order ${orderId} could not be picked up.`;
//         break;
//       case "Inscan At Hub":
//         title = "In-Scan at Hub";
//         body = `Order ${orderId} in-scanned at hub.`;
//         break;
//       case "In-Scan at Hub":
//         title = "In-Scan at Hub";
//         body = `Order ${orderId} in-scanned at hub.`;
//         break;
//       case "Out For Delivery":
//         title = "Out for Delivery";
//         body = `Order ${orderId} is out for delivery.`;
//         break;
//       case "Out for Delivery from Jeebly":
//         title = "Out for Delivery from Jeebly";
//         body = `Order ${orderId} out for delivery via Jeebly.`;
//         break;
//       case "Undelivered":
//         title = "Undelivered";
//         body = `Order ${orderId} marked as undelivered.`;
//         break;
//       case "On-Hold":
//         title = "Order On Hold";
//         body = `Order ${orderId} has been placed on hold.`;
//         break;
//       case "Reached At Hub":
//         title = "Reached at Hub";
//         body = `Order ${orderId} has reached the hub.`;
//         break;
//       case "RTO":
//         title = "RTO Initiated";
//         body = `Return to Origin (RTO) initiated for order ${orderId}.`;
//         break;
//       case "RTO Delivered":
//         title = "RTO Delivered";
//         body = `RTO delivery completed for order ${orderId}.`;
//         break;
//       case "Order Updated":
//         title = "Order Updated";
//         body = `Order ${orderId} details have been updated.`;
//         break;
//       case "Rescheduled":
//         title = "Delivery Rescheduled";
//         body = `Delivery rescheduled for order ${orderId}.`;
//         break;
//       case "QC-Rejected Pickup Scheduled":
//         title = "QC-Rejected Pickup Scheduled";
//         body = `Pickup scheduled for QC-rejected order ${orderId}.`;
//         break;
//       case "QC-Rejected Pickup Completed":
//         title = "QC-Rejected Pickup Completed";
//         body = `QC-rejected pickup completed for order ${orderId}.`;
//         break;
//       case "QC-Rejected RTO":
//         title = "QC-Rejected RTO";
//         body = `RTO initiated for QC-rejected order ${orderId}.`;
//         break;
//       case "QC-Rejected RTO Delivered":
//         title = "QC-Rejected RTO Delivered";
//         body = `QC-rejected RTO delivered for order ${orderId}.`;
//         break;
//       case "Rejected Return Scheduled":
//         title = "Rejected Return Scheduled";
//         body = `Return scheduled for rejected order ${orderId}.`;
//         break;
//       case "Rejected Pickup Completed":
//         title = "Rejected Pickup Completed";
//         body = `Pickup completed for rejected order ${orderId}.`;
//         break;
//       case "Rejected Out For Delivery":
//         title = "Rejected Out for Delivery";
//         body = `Rejected order ${orderId} out for delivery.`;
//         break;
//       case "Rejected Return Delivered":
//         title = "Rejected Return Delivered";
//         body = `Rejected return delivered for order ${orderId}.`;
//         break;
//       case "Buyer Wanted Return Item":
//         title = "Buyer Return Requested";
//         body = `Buyer has requested return for order ${orderId}.`;
//         break;
//       // New statuses from returnProcessingDetails
//       case "Return In Progress":
//         title = "Return In Progress";
//         body = `Return process is now in progress for order ${orderId}.`;
//         break;
//       case "Return In KukuWarehouse":
//         title = "Return Arrived at Warehouse";
//         body = `Return for order ${orderId} has arrived at Kuku Warehouse.`;
//         break;
//       case "Return Quality Check Done":
//         title = "Return Quality Check Completed";
//         body = `Quality check for return order ${orderId} is done.`;
//         break;
//       case "Return Delivered to Seller":
//         title = "Return Delivered to Seller";
//         body = `Return for order ${orderId} has been delivered to seller.`;
//         break;
//       case "Return In Transit to Warehouse":
//         title = "Return In Transit to Warehouse";
//         body = `Return for order ${orderId} is in transit to warehouse.`;
//         break;
//       case "Return Out for Delivery to Warehouse":
//         title = "Return Out for Delivery to Warehouse";
//         body = `Return for order ${orderId} is out for delivery to warehouse.`;
//         break;
//       default:
//         title = "Order Status Updated";
//         body = `Order ${orderId} status has been updated to ${status}.`;
//     }

//     // Fetch order for rich data (image, awbNumber from processing/return)
//     let productImage = "";
//     try {
//       const order = await Order.findById(orderId).populate('products.product', 'images');
//       productImage = order?.products[0]?.product?.images[0] || '';
//       awbNumber = order?.processingDetails?.pickupDetails?.awbNumber ||
//                   order?.processingDetails?.deliveryDetails?.trackingNumber ||
//                   order?.returnProcessingDetails?.buyerPickup?.trackingNumber ||
//                   order?.returnProcessingDetails?.sellerDelivery?.trackingNumber || '';
//     } catch (fetchError) {
//       console.log("Warning: Could not fetch order for rich data:", fetchError);
//     }

//     // Find admins
//     const admins = await Admin.find({
//       fcmToken: { $exists: true, $ne: null },
//       permissions: "Orders",
//     });

//     if (!admins.length) {
//       console.log("No admins for notification");
//       return;
//     }

//     for (const admin of admins) {
//       await Notification.create({
//         adminId: admin._id,
//         title,
//         body,
//         orderId: orderId,
//         image: productImage,
//         awbNumber,
//       });

//       await sendPushNotification(admin.fcmToken, title, body, {
//         orderId: orderId.toString(),
//         awbNumber,
//         imageUrl: productImage,
//       });
//     }

//     console.log(`✅ Notifications sent for order ${orderId} - Status: ${status}`);
//   } catch (error) {
//     console.error("Notification error:", error);
//   }
// };

// src/controllers/adminNotificationController.js

import Notification from "../models/adminNotification.js";
import Admin from "../models/admin.js";
import { sendPushNotification } from "../services/firebaseNotificationService.js";
import Order from "../models/order.js";
import Kukuit from "../models/kukuit.js";
import Giveaway from "../models/Giveaway.js";

// Generic Admin Notification for Order, Kukuit, Giveaway
export const sendOrderStatusNotification = async ({
  entityId,
  entityType,
  status,
  awbNumber: providedAwbNumber = "",
}) => {
  let title = "Status Updated";
  let body = `${entityType} ${entityId} status updated to ${status}`;
  let productImage = "";
  let awbNumber = providedAwbNumber;

  try {
    let model, populatePath, titleMap, bodyTemplate;

    // === Determine Model & Config ===
    if (entityType === "Order") {
      model = Order;
      populatePath = "products.product";
      titleMap = getOrderTitleMap();
      bodyTemplate = (id) => `Order ${id} status updated to ${status}.`;
    } else if (entityType === "Kukuit") {
      model = Kukuit;
      populatePath = "products";
      titleMap = getKukuitTitleMap();
      bodyTemplate = (id) => `Kukuit ${id} status updated to ${status}.`;
    } else if (entityType === "Giveaway") {
      model = Giveaway;
      populatePath = "products";
      titleMap = getGiveawayTitleMap();
      bodyTemplate = (id) => `Giveaway ${id} status updated to ${status}.`;
    } else {
      console.log("Unknown entityType:", entityType);
      return;
    }

    // === Set Title from Map ===
    title = titleMap[status] || `${entityType} Status Updated`;

    // === Set Body ===
    body = bodyTemplate(entityId);

    // === Fetch Entity for Image & AWB (if not provided) ===
    try {
      const entity = await model
        .findById(entityId)
        .populate(populatePath, "images");

      // Extract first product image
      if (entity?.products?.length > 0) {
        const firstProduct = entity.products[0];
        productImage = firstProduct?.images?.[0] || "";
      }

      // Extract AWB if not provided
      if (!awbNumber) {
        if (entityType === "Order") {
          awbNumber =
            entity?.processingDetails?.pickupDetails?.awbNumber ||
            entity?.processingDetails?.deliveryDetails?.trackingNumber ||
            entity?.returnProcessingDetails?.buyerPickup?.trackingNumber ||
            entity?.returnProcessingDetails?.sellerDelivery?.trackingNumber ||
            "";
        } else if (entityType === "Kukuit") {
          awbNumber =
            entity?.kukuitProcessingDetails?.pickupDetails?.awbNumber || "";
        } else if (entityType === "Giveaway") {
          awbNumber =
            entity?.giveawayProcessingDetails?.pickupDetails?.awbNumber || "";
        }
      }
    } catch (fetchError) {
      console.log(
        `Warning: Could not fetch ${entityType} for rich data:`,
        fetchError.message
      );
    }

    // === Find Admins with FCM Token & Orders Permission ===
    const admins = await Admin.find({
      fcmToken: { $exists: true, $ne: null },
      permissions: "Orders", // Can be extended later
    });

    if (!admins.length) {
      console.log("No admins found with FCM token and Orders permission");
      return;
    }

    // === Send Notification to Each Admin ===
    for (const admin of admins) {
      const notificationData = {
        adminId: admin._id,
        title,
        body,
        image: productImage,
        awbNumber,
        read: false,
      };

      // Attach ID based on entity type
      if (entityType === "Order") notificationData.orderId = entityId;
      if (entityType === "Kukuit") notificationData.kukuitId = entityId;
      if (entityType === "Giveaway") notificationData.giveawayId = entityId;

      // Save to DB
      await Notification.create(notificationData);

      console.log("📤 Sending to Firebase:", {
        entityId: entityId.toString(),
        entityType,
        awbNumber,
        imageUrl: productImage,
      });

      // Send Push
      await sendPushNotification(admin.fcmToken, title, body, {
        entityId: entityId.toString(),
        entityType,
        awbNumber,
        imageUrl: productImage,
      });
    }

    console.log(`${entityType} Notification Sent: ${entityId} → ${status}`);
  } catch (error) {
    console.error(
      `Notification Error [${entityType} ${entityId}]:`,
      error.message
    );
  }
};

// === Title Maps ===

const getOrderTitleMap = () => ({
  Pending: "New Order Placed",
  Confirmed: "Order Confirmed",
  "Customer Care": "Customer Care Assigned",
  "Assigned to Pickup": "Pickup Agent Assigned",
  "Assigned to Quality check": "Quality Check Assigned",
  "Out for delivery": "Out for Delivery",
  "Quality check Done": "Quality Check Completed",
  Packed: "Order Packed",
  Picked: "Order Picked Up",
  "In Transit": "In Transit",
  "In KukuWarehouse": "Arrived at Kuku Warehouse",
  Delivered: "Order Delivered",
  "Rented Return Scheduled": "Rented Return Scheduled",
  "Rented Return Delivered": "Rented Return Delivered",
  "Return Picked Up": "Return Picked Up",
  Returned: "Order Returned",
  Cancelled: "Order Cancelled",
  Rejected: "Order Rejected",
  "Pickup Scheduled": "Pickup Scheduled",
  "Pickup Scheduled For Delivery": "Pickup Scheduled for Delivery",
  "Pickup Completed": "Pickup Completed",
  "Pickup Completed from Seller": "Pickup from Seller Completed",
  "Pickup Completed from Kuku Warehouse": "Pickup from Warehouse Completed",
  "Not Picked Up": "Not Picked Up",
  "Inscan At Hub": "In-Scan at Hub",
  "In-Scan at Hub": "In-Scan at Hub",
  "Out For Delivery": "Out for Delivery",
  "Out for Delivery from Jeebly": "Out for Delivery from Jeebly",
  Undelivered: "Undelivered",
  "On-Hold": "Order On Hold",
  "Reached At Hub": "Reached at Hub",
  RTO: "RTO Initiated",
  "RTO Delivered": "RTO Delivered",
  "Order Updated": "Order Updated",
  Rescheduled: "Delivery Rescheduled",
  "QC-Rejected Pickup Scheduled": "QC-Rejected Pickup Scheduled",
  "QC-Rejected Pickup Completed": "QC-Rejected Pickup Completed",
  "QC-Rejected RTO": "QC-Rejected RTO",
  "QC-Rejected RTO Delivered": "QC-Rejected RTO Delivered",
  "Rejected Return Scheduled": "Rejected Return Scheduled",
  "Rejected Pickup Completed": "Rejected Pickup Completed",
  "Rejected Out For Delivery": "Rejected Out for Delivery",
  "Rejected Return Delivered": "Rejected Return Delivered",
  "Buyer Wanted Return Item": "Buyer Return Requested",
  "Return In Progress": "Return In Progress",
  "Return In KukuWarehouse": "Return Arrived at Warehouse",
  "Return Quality Check Done": "Return Quality Check Completed",
  "Return Delivered to Seller": "Return Delivered to Seller",
  "Return In Transit to Warehouse": "Return In Transit to Warehouse",
  "Return Out for Delivery to Warehouse":
    "Return Out for Delivery to Warehouse",
});

const getKukuitTitleMap = () => ({
  "Pickup Completed from Seller": "Kukuit Pickup from Seller",
  "Reached At Hub": "Kukuit Reached Hub",
  "Out for Delivery": "Kukuit Out for Delivery",
  "In KukuWarehouse": "Kukuit Arrived at Warehouse",
  "QC-Rejected Pickup Scheduled": "Kukuit QC-Rejected Pickup Scheduled",
  "QC-Rejected Pickup Completed": "Kukuit QC-Rejected Pickup Done",
  "QC-Rejected RTO": "Kukuit QC-Rejected RTO",
  "QC-Rejected RTO Delivered": "Kukuit QC-Rejected RTO Delivered",
});

const getGiveawayTitleMap = () => ({
  "Pickup Completed from Seller": "Giveaway Pickup from Seller",
  "Reached At Hub": "Giveaway Reached Hub",
  "Out for Delivery": "Giveaway Out for Delivery",
  "In KukuWarehouse": "Giveaway Arrived at Warehouse",
  "QC-Rejected Pickup Scheduled": "Giveaway QC-Rejected Pickup Scheduled",
  "QC-Rejected Pickup Completed": "Giveaway QC-Rejected Pickup Done",
  "QC-Rejected RTO": "Giveaway QC-Rejected RTO",
  "QC-Rejected RTO Delivered": "Giveaway QC-Rejected RTO Delivered",
});
