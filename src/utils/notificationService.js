const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendNotification = async (email, subject, message) => {
  try {
    console.log(`Attempting to send email to: ${email}`);
    console.log(`Email User: ${process.env.EMAIL_USER}`);
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject,
      text: message,
    });
    console.log("Email sent successfully");
  } catch (error) {
    console.error("Failed to send email:", error);
    throw new Error("Failed to send notification");
  }
};

const notifyRequestReceived = async (email, pickupId) => {
  const subject = "Kukit Request Received";
  const message = `Your Kukit request (ID: ${pickupId}) has been received. We will review it soon.`;
  await sendNotification(email, subject, message);
};

const notifyApproved = async (email, pickupId) => {
  const subject = "Kukit Request Approved";
  const message = `Your Kukit request (ID: ${pickupId}) has been approved. Pickup team will be assigned soon.`;
  await sendNotification(email, subject, message);
};

const notifyRejected = async (email, pickupId, rejectionReason) => {
  const subject = "Kukuit Request Rejected";
  const message = `Your Kukuit request (ID: ${pickupId}) has been rejected. Reason: ${rejectionReason}.`;
  await sendNotification(email, subject, message);
};

const notifyPickupAssigned = async (email, pickupId, assignedTeam) => {
  const subject = "Pickup Team Assigned";
  const message = `Pickup team (${assignedTeam}) has been assigned for your Kukuit (ID: ${pickupId}). Expect contact soon.`;
  await sendNotification(email, subject, message);
};

const notifyPickedUp = async (email, pickupId) => {
  const subject = "Items Picked Up";
  const message = `Your items for Kukuit (ID: ${pickupId}) have been picked up successfully.`;
  await sendNotification(email, subject, message);
};

const notifyDeliveredToWarehouse = async (email, pickupId) => {
  const subject = "Items Delivered to Warehouse";
  const message = `Your items for Kukuit (ID: ${pickupId}) have been delivered to Kuku Warehouse. Quality check in progress.`;
  await sendNotification(email, subject, message);
};

const notifyQualityAssigned = async (email, pickupId) => {
  const subject = "Quality Team Assigned";
  const message = `Quality team has been assigned for your Kukuit (ID: ${pickupId}). Processing your items.`;
  await sendNotification(email, subject, message);
};

const notifyQualityCompleted = async (
  email,
  pickupId,
  totalListed,
  totalGiveaway,
  totalItems
) => {
  const subject = "Kukit Processing Completed";
  const message = `Kukit processing for ID: ${pickupId} is complete. Out of ${totalItems} items: ${totalListed} listed for sale, ${totalGiveaway} moved to giveaway. Check your dashboard.`;
  await sendNotification(email, subject, message);
};

// * Giveaway notifications

const notifyApprovedGiveAway = async (email, pickupId) => {
  const subject = "GiveAway Request Approved";
  const message = `Your GiveAway request (ID: ${pickupId}) has been approved. Pickup team will be assigned soon.`;
  await sendNotification(email, subject, message);
};

const notifyRejectedGiveAway = async (email, pickupId, rejectionReason) => {
  const subject = "GiveAway Request Rejected";
  const message = `Your GiveAway request (ID: ${pickupId}) has been rejected. Reason: ${rejectionReason}.`;
  await sendNotification(email, subject, message);
};

// * Seller notifications
const notifyShipmentScheduled = async (email, orderId, awbNo) => {
  const subject = "Shipment Scheduled";
  const message = `Your shipment for order #${orderId} is scheduled with AWB number ${awbNo}.`;
  console.log(`Sending email to ${email} with message: ${message}`);
  await sendNotification(email, subject, message);
};

const notifyPickupCompleted = async (email, orderId, pickupDate, awbNumber) => {
  const subject = "Pickup Completed";
  const message = `Your item for order #${orderId} was picked up on ${pickupDate} with AWB #${awbNumber}.`;
  await sendNotification(email, subject, message);
};

const notifyDeliveredKukuWarehouse = async (email, orderId, awbNumber) => {
  const subject = "Delivered to Kuku Warehouse";
  const message = `Your order #${orderId} is delivered in Kuku Warehouse with AWB #${awbNumber}.`;
  await sendNotification(email, subject, message);
};

// * Buyer notifications
const notifyDeliveryScheduled = async (email, orderId, awbNumber) => {
  const subject = "Scheduled For Delivery";
  const message = `Your order #${orderId} is Scheduled For Delivery with AWB #${awbNumber}.`;
  await sendNotification(email, subject, message);
};

const notifyOutForDelivery = async (email, orderId, awbNumber) => {
  const subject = "Out For Delivery";
  const message = `Your order #${orderId} has been Out For Delivery with AWB #${awbNumber}. It will arrive soon.`;
  await sendNotification(email, subject, message);
};

const notifyDeliveredToBuyer = async (email, orderId, awbNumber) => {
  const subject = "Delivered";
  const message = `Your order #${orderId} has been delivered with AWB #${awbNumber}. Thank you for shopping!`;
  await sendNotification(email, subject, message);
};

const notifyDeliveryToSeller = async (email, orderId, awbNumber) => {
  const subject = "Delivered";
  const message = `Your item for order #${orderId} has been delivered to the buyer with AWB #${awbNumber}.`;
  await sendNotification(email, subject, message);
};

const notifyQualityFail = async (email, itemName, reason, damageImage) => {
  const subject = "Item Quality Check Failed";
  const message = `Your item "${itemName}" has failed the quality check. Reason: ${reason}. Damage details: ${damageImage}. Please review and contact support if needed.`;
  await sendNotification(email, subject, message);
};

const notifyReverseShipment = async (email, orderId, awbNumber) => {
  const subject = "Item Return Initiated";
  const message = `Your item for order #${orderId} is being returned due to quality failure. AWB Number: ${awbNumber}. Track your shipment for updates.`;
  await sendNotification(email, subject, message);
};

const notifyOutForReverseDelivery = async (sellerEmail, orderId, awbNumber) => {
  try {
    const subject = "Reverse Shipment Out for Delivery";
    const message = `Your item for order #${orderId} is out for reverse delivery with AWB #${awbNumber}. Track your shipment for updates.`;
    await sendNotification(sellerEmail, subject, message);
  } catch (error) {
    throw error; // Re-throw to handle upstream
  }
};

const notifyRtoDelivered = async (
  sellerEmail,
  orderId,
  awbNumber,
  rejectionReason
) => {
  try {
    const subject = "Reverse Shipment Delivered";
    const message = `Your item for order #${orderId} has been delivered back with AWB #${awbNumber}. Reason: ${
      rejectionReason || "No reason provided"
    }.`;
    await sendNotification(sellerEmail, subject, message);
  } catch (error) {
    throw error; // Re-throw to handle upstream
  }
};

// * Giveaway notifications

const notifyGiveawayCreated = async (
  email,
  requestId,
  pickupTime,
  numberOfItems
) => {
  const subject = "Giveaway Created Successfully";
  const message = `Your giveaway request (ID: ${requestId}) has been created successfully. 
Pickup time: ${pickupTime}. 
Number of items: ${numberOfItems}.
We will notify you once pickup is scheduled.`;
  await sendNotification(email, subject, message);
};

// NEW: Notify buyer for return pickup completed
const notifyReturnPickupCompleted = async (buyerEmail, orderId, awbNumber) => {
  try {
    const subject = "Your Return Pickup is Completed";
    const message = `Great news! Your return pickup for order #${orderId} has been completed with AWB #${awbNumber}. The item is now on its way to our warehouse for processing. We'll update you on the next steps soon.`;
    await sendNotification(buyerEmail, subject, message);
  } catch (error) {
    throw error; // Re-throw to handle upstream
  }
};

// NEW: Notify for return delivered to warehouse (e.g., to buyer or admin)
const notifyReturnDeliveredToWarehouse = async (
  buyerEmail,
  orderId,
  awbNumber
) => {
  try {
    const subject = "Your Return Item Has Arrived at Warehouse";
    const message = `Your returned item for order #${orderId} with AWB #${awbNumber} has safely arrived at our warehouse. It will now undergo quality check. Stay tuned for the outcome and refund details if approved.`;
    await sendNotification(buyerEmail, subject, message);
  } catch (error) {
    throw error; // Re-throw to handle upstream
  }
};

// NEW: For notifying seller for QC fail delivery
const notifyReturnSellerDelivery = async (sellerEmail, orderId, awbNumber) => {
  try {
    const subject = "QC Failed Item Delivery Scheduled";
    const message = `The QC failed item for order #${orderId} is scheduled for delivery back to you with AWB #${awbNumber}. Please prepare to receive it and contact us if you have any questions.`;
    await sendNotification(sellerEmail, subject, message);
  } catch (error) {
    throw error; // Re-throw to handle upstream
  }
};



// RENTED: Notify renter for return pickup completed
const notifyRentedReturnPickupCompleted = async (renterEmail, orderId, awbNumber) => {
  try {
    const subject = "Your Rented Item Return Pickup is Completed";
    const message = `Good news! The return pickup for your rented item (Order #${orderId}) has been completed successfully with AWB #${awbNumber}. The item is now on its way to our warehouse. We'll notify you once it's received and verified.`;
    await sendNotification(renterEmail, subject, message);
  } catch (error) {
    throw error;
  }
};

// RENTED: Notify renter when item reaches warehouse
const notifyRentedReturnDeliveredToWarehouse = async (renterEmail, orderId, awbNumber) => {
  try {
    const subject = "Your Rented Item Has Reached Our Warehouse";
    const message = `Your rented item for Order #${orderId} with AWB #${awbNumber} has safely arrived at our warehouse. It will now go through a quick quality check to ensure everything is in good condition. We'll update you shortly regarding deposit/refund processing.`;
    await sendNotification(renterEmail, subject, message);
  } catch (error) {
    throw error;
  }
};

// RENTED: Notify seller when item is being returned (final delivery)
const notifyRentedReturnSellerDelivery = async (sellerEmail, orderId, awbNumber) => {
  try {
    const subject = "Rented Item Returned to You";
    const message = `The rented item for Order #${orderId} has completed its return process and is now being delivered back to you with AWB #${awbNumber}. Please confirm receipt upon delivery.`;
    await sendNotification(sellerEmail, subject, message);
  } catch (error) {
    throw error;
  }
};


module.exports = {
  notifyRequestReceived,
  notifyApproved,
  notifyRejected,
  notifyPickupAssigned,
  notifyPickedUp,
  notifyDeliveredToWarehouse,
  notifyQualityAssigned,
  notifyQualityCompleted,
  notifyShipmentScheduled,
  notifyPickupCompleted,
  notifyDeliveredKukuWarehouse,
  notifyDeliveryScheduled,
  notifyOutForDelivery,
  notifyDeliveredToBuyer,
  notifyDeliveryToSeller,
  notifyQualityFail,
  notifyReverseShipment,
  notifyOutForReverseDelivery,
  notifyRtoDelivered,
  notifyGiveawayCreated,
  notifyApprovedGiveAway,
  notifyRejectedGiveAway,
  notifyReturnPickupCompleted,
  notifyReturnDeliveredToWarehouse,
  notifyReturnSellerDelivery,
  notifyRentedReturnPickupCompleted,
  notifyRentedReturnDeliveredToWarehouse,
  notifyRentedReturnSellerDelivery
};
