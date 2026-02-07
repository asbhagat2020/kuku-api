const mongoose = require("mongoose");
const Stripe = require("stripe");
const Order = require("../models/order"); // Import your order model
const User = require("../models/user"); // Import your user model
const Cart = require("../models/cart"); // Import your cart model
const Product = require("../models/product");
const Invoice = require("../models/invoice");
const Offer = require("../models/offer");
const OfferNotification = require("../models/offerNotification");
const nodemailer = require("nodemailer");
const {
  generateInvoiceNumber,
  generateInvoicePDF,
  uploadToS3,
} = require("../services/invoiceService");
const { sendOrderStatusNotification } = require("./firebaseNotificationController");
require("dotenv").config();

console.log(process.env.STRIPE_SECRET_KEY);
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// very important controller for handling payments

exports.buyMakePayment = async (req, res) => {
  try {
    console.log("makePayment: User:", req.user); // Debug log
    const { products, orderId } = req.body;

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: "No products provided" });
    }

    const userId = req.user ? req.user.id : null; // Use req.user.id instead of req.user._id
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (!orderId) {
      return res.status(400).json({ error: "Order ID is required" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const lineItems = products.map((product) => ({
      price_data: {
        currency: "aed",
        product_data: {
          name: product.name,
          description: product.description,
          images: product.image ? [product.image] : [],
        },
        unit_amount: Math.round(product.price * 100),
      },
      quantity: product.count,
    }));

    console.log("Creating Stripe session with metadata:", {
      orderId: orderId.toString(),
      userId: userId.toString(),
    }); // Debug log

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${process.env.FRONTEND_URL}/AllOrders?success=true`,
      cancel_url: `${process.env.FRONTEND_URL}/AllOrders?canceled=true`,
      metadata: {
        orderId: orderId.toString(),
        userId: userId.toString(), // Ensure userId is a string
      },
    });

    res.json({ id: session.id });
  } catch (error) {
    console.error("Error creating Stripe session:", {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({
      error: "An error occurred while processing the payment",
      details: error.message,
    });
  }
};

exports.rentMakePayment = async (req, res) => {
  try {
    const { products, orderId, finalAmount } = req.body;

    // Validate inputs
    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: "No products provided" });
    }

    if (!orderId) {
      return res.status(400).json({ error: "Order ID is required" });
    }

    if (!finalAmount || isNaN(finalAmount) || finalAmount <= 0) {
      return res.status(400).json({ error: "Invalid final amount" });
    }

    // Extract userId and validate
    const userId = req.user && (req.user.id || req.user._id);
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    // Verify order exists
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Validate order belongs to user
    if (order.userId && order.userId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "Unauthorized access to order" });
    }

    // Validate total amount
    const calculatedTotal = products.reduce(
      (sum, product) => sum + (product.price || 0) * (product.count || 1),
      0
    );
    if (Math.abs(calculatedTotal - finalAmount) > 0.01) {
      return res.status(400).json({
        error: "Final amount does not match calculated total",
        calculatedTotal,
        providedTotal: finalAmount,
      });
    }

    // Create line items for Stripe
    const lineItems = products.map((product, index) => {
      if (!product.name) {
        console.error(`Missing name for product at index ${index}`, product);
        throw new Error(`Missing name for product at index ${index}`);
      }
      if (!product.price || isNaN(product.price)) {
        console.error(`Invalid price for product at index ${index}`, product);
        throw new Error(`Invalid price for product at index ${index}`);
      }

      return {
        price_data: {
          currency: "aed",
          product_data: {
            name: product.name,
            description: product.description || "No description",
            images: product.image ? [product.image] : [],
          },
          unit_amount: Math.round(product.price * 100), // Convert to cents
        },
        quantity: product.count || 1,
      };
    });

    console.log("Stripe Line Items:", JSON.stringify(lineItems, null, 2));

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${process.env.FRONTEND_URL}/AllOrders?success=true`,
      cancel_url: `${process.env.FRONTEND_URL}/AllOrders?canceled=true`,
      metadata: {
        orderId: orderId.toString(),
        userId: userId.toString(),
      },
    });

    console.log("Created Stripe session:", session.id);

    res.json({ id: session.id });
  } catch (error) {
    console.error("Error creating Stripe session:", {
      message: error.message,
      stack: error.stack,
      requestBody: req.body,
    });
    res.status(500).json({
      error: "An error occurred while processing the payment",
      details:
        process.env.NODE_ENV === "production" ? undefined : error.message,
    });
  }
};

exports.checkoutWithOffer = async (req, res) => {
  try {
    const { products, orderId, discount, finalAmount, shippingAddress } =
      req.body;

    if (!products || products.length === 0 || !orderId || !shippingAddress) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Fetch order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Validate buyer
    if (!order.buyer || typeof order.buyer !== "object") {
      return res.status(400).json({ message: "Invalid buyer data in order" });
    }

    // Fetch cart
    const cart = await Cart.findOne({ user: order.buyer });
    if (!cart || cart.products.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    // Validate cart products against order products
    const offerIds = products.map((p) => p.offerId).filter(Boolean);
    if (offerIds.length !== products.length) {
      return res
        .status(400)
        .json({ message: "All products must have an offerId" });
    }

    const cartOfferIds = cart.products
      .filter((p) => p.offerId)
      .map((p) => p.offerId.toString());

    for (const offerId of offerIds) {
      if (!cartOfferIds.includes(offerId)) {
        return res
          .status(400)
          .json({ message: `Offer ${offerId} not found in cart` });
      }
    }

    // Fetch offers for validation
    const offers = await Offer.find({ _id: { $in: offerIds } });
    if (offers.length !== offerIds.length) {
      return res.status(404).json({ message: "One or more offers not found" });
    }

    for (const offer of offers) {
      if (offer.checkoutStatus !== "PendingCheckout") {
        return res.status(400).json({
          message: `Offer ${offer._id} is not in a valid checkout state`,
        });
      }
    }

    // Prepare Stripe line items
    const lineItems = products.map((item) => {
      const offer = offers.find((o) => o._id.toString() === item.offerId);
      const price = offer.offerPrice || item.price;
      const discountedPrice = discount
        ? Math.max(0, price - discount / products.length)
        : price;

      return {
        price_data: {
          currency: "aed",
          product_data: {
            name: item.name,
            images: item.image ? [item.image] : [],
            metadata: { offerId: item.offerId, productId: item.product },
          },
          unit_amount: Math.round(discountedPrice * 100),
        },
        quantity: item.count || 1,
      };
    });

    let frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      console.error("FRONTEND_URL is not defined in .env");
      return res.status(500).json({
        message: "Server configuration error: FRONTEND_URL not defined",
      });
    }
    if (
      !frontendUrl.startsWith("http://") &&
      !frontendUrl.startsWith("https://")
    ) {
      console.warn("FRONTEND_URL is missing scheme, defaulting to http://");
      frontendUrl = `http://${frontendUrl}`;
    }

    const userIdString = order.buyer.toString();

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${frontendUrl}/AllOrders?success=true`,
      cancel_url: `${frontendUrl}/AllOrders?canceled=true`,
      metadata: { orderId: orderId.toString(), userId: userIdString },
    });

    // Do NOT update order or offer status here; wait for webhook
    // Do NOT clear cart here
    return res.status(200).json(session);
  } catch (error) {
    console.error("Error in checkout-offer:", error.stack);

    // Reset offer status to NotCheckedOut only if Stripe session creation fails
    const offerIds =
      req.body.products?.map((p) => p.offerId).filter(Boolean) || [];
    if (offerIds.length > 0) {
      await Offer.updateMany(
        { _id: { $in: offerIds }, checkoutStatus: "PendingCheckout" },
        { $set: { checkoutStatus: "NotCheckedOut" } }
      );
      console.log(`Reset offer statuses for ${offerIds} to NotCheckedOut`);
    }

    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

//before add make an offer code

// exports.handleWebhook = async (req, res) => {
//   const signature = req.headers["stripe-signature"];
//   let event;

//   try {
//     event = stripe.webhooks.constructEvent(
//       req.body,
//       signature,
//       process.env.STRIPE_WEBHOOK_SECRET
//     );
//   } catch (err) {
//     console.error(`⚠️ Webhook signature verification failed:`, err.message);
//     return res.status(400).send(`Webhook Error: ${err.message}`);
//   }

//   switch (event.type) {
//     case "checkout.session.completed":
//     case "checkout.session.async_payment_succeeded": {
//       const session = event.data.object;
//       const { orderId, userId } = session.metadata;

//       try {
//         const order = await Order.findById(orderId).populate(
//           "buyer",
//           "email name"
//         );
//         if (!order) {
//           console.error("Order not found for ID:", orderId);
//           return res.status(404).send("Order not found");
//         }

//         if (order.isPaid) {
//           console.log(`Order ${orderId} is already paid`);
//           return res.status(200).json({ received: true });
//         }

//         // Update order payment status
//         order.isPaid = true;
//         order.paidAt = new Date();
//         order.PaymentID = session.payment_intent;
//         order.orderStatus = "Confirmed";

//         for (const item of order.products) {
//           if (!item.isRental) {
//             console.log(`Updating product ${item.product} to Sold`);
//             await Product.findByIdAndUpdate(
//               item.product,
//               { $set: { "approval.status": "Sold" } },
//               { new: true }
//             );
//           }
//         }

//         await order.save();

//         // Clear cart
//         if (userId) {
//           await Cart.findOneAndUpdate(
//             { user: userId },
//             { $set: { products: [], total: 0 } }
//           );
//         }

//         // Generate and save invoice
//         const invoiceNumber = await generateInvoiceNumber();
//         const pdfBuffer = await generateInvoicePDF({
//           ...order.toObject(),
//           rentalDetails: order.products
//             .filter((p) => p.isRental)
//             .map((p) => ({
//               productName: p.productName,
//               rentalDurationHours: p.rentalDurationHours,
//               rentalBasePrice: p.rentalBasePrice,
//               rentalOveragePrice: p.rentalOveragePrice,
//               depositAmount: order.depositAmount,
//             })),
//         });
//         const pdfUrl = await uploadToS3(pdfBuffer, `${invoiceNumber}.pdf`);

//         const invoice = new Invoice({
//           invoiceId: invoiceNumber,
//           order: order._id,
//           invoiceUrl: pdfUrl,
//         });
//         await invoice.save();

//         // Link invoice to order
//         order.invoice = invoice._id;
//         await order.save();

//         // Send Invoice via Email
//         const transporter = nodemailer.createTransport({
//           host: process.env.EMAIL_HOST,
//           port: process.env.EMAIL_PORT,
//           secure: true,
//           auth: {
//             user: process.env.EMAIL_USER,
//             pass: process.env.EMAIL_PASS,
//           },
//         });

//         const mailOptions = {
//           from: process.env.EMAIL_USER,
//           to: order.buyer.email,
//           subject: `Your Invoice - Order #${order._id}`,
//           text: `Dear ${
//             order.buyerName
//           },\n\nPlease find your invoice attached for Order #${
//             order._id
//           }.\nInvoice URL: ${pdfUrl}\n\nRental Details:\n${order.products
//             .filter((p) => p.isRental)
//             .map(
//               (p) =>
//                 `- ${p.productName}: ${p.rentalDurationHours} hours (Base: AED ${p.rentalBasePrice}, Overage: AED ${p.rentalOveragePrice}, Deposit: AED ${order.depositAmount})`
//             )
//             .join("\n")}\n\nThank you for shopping with us!\nKuku Team`,
//           attachments: [
//             {
//               filename: `${invoiceNumber}.pdf`,
//               content: pdfBuffer,
//               contentType: "application/pdf",
//             },
//           ],
//         };

//         await transporter.sendMail(mailOptions);

//         console.log(
//           `✅ Payment succeeded and invoice generated for order: ${orderId}`
//         );
//         res.status(200).json({
//           received: true,
//           invoice: {
//             invoiceId: invoiceNumber,
//             invoiceUrl: pdfUrl,
//           },
//         });
//       } catch (error) {
//         console.error("Error processing successful payment:", error);
//         res.status(500).json({ error: "Failed to process webhook" });
//       }
//       break;
//     }

//     case "checkout.session.async_payment_failed": {
//       const session = event.data.object;
//       const { orderId } = session.metadata;

//       try {
//         const order = await Order.findById(orderId);
//         if (!order) {
//           console.error("Order not found for ID:", orderId);
//           return res.status(404).send("Order not found");
//         }

//         order.orderStatus = "Payment Failed";
//         await order.save();

//         console.log(`⚠️ Async payment failed for order: ${orderId}`);
//         res.status(200).json({ received: true });
//       } catch (error) {
//         console.error("Error processing async payment failure:", error);
//         res.status(500).json({ error: "Failed to process webhook" });
//       }
//       break;
//     }

//     case "checkout.session.expired": {
//       const session = event.data.object;
//       const { orderId } = session.metadata;

//       try {
//         const order = await Order.findById(orderId);
//         if (!order) {
//           console.error("Order not found for ID:", orderId);
//           return res.status(404).send("Order not found");
//         }

//         order.orderStatus = "Expired";
//         await order.save();

//         console.log(`⏳ Session expired for order: ${orderId}`);
//         res.status(200).json({ received: true });
//       } catch (error) {
//         console.error("Error processing session expiration:", error);
//         res.status(500).json({ error: "Failed to process webhook" });
//       }
//       break;
//     }

//     default:
//       console.log(`Unhandled event type ${event.type}`);
//       res.status(200).json({ received: true });
//   }
// };

// important code for handling Stripe webhooks and checkout sessions
// exports.handleWebhook = async (req, res) => {
//   const signature = req.headers["stripe-signature"];
//   let event;

//   try {
//     console.log("Webhook Request Received on port 5000: Verifying signature...");
//     event = stripe.webhooks.constructEvent(
//       req.body,
//       signature,
//       process.env.STRIPE_WEBHOOK_SECRET
//     );
//   } catch (err) {
//     console.error(`Webhook signature verification failed:`, err.message);
//     return res.status(400).send(`Webhook Error: ${err.message}`);
//   }

//   console.log("Webhook Event Received:", event.type);
//   console.log("Webhook Payload Metadata:", event.data.object.metadata);

//   switch (event.type) {
//     case "checkout.session.completed":
//     case "checkout.session.async_payment_succeeded": {
//       const session = event.data.object;
//       const { orderId, userId } = session.metadata;

//       try {
//         const order = await Order.findById(orderId)
//         .populate("buyer","email name")
//         .populate({
//             path: 'products.product',
//             populate: {
//               path: 'size',
//               select: 'sizeName',
//             },
//           });
//         if (!order) {
//           console.error("Order not found for ID:", orderId);
//           return res.status(404).send("Order not found");
//         }

//         console.log("Order Found:", order._id, "Is Paid:", order.isPaid);
//         console.log("Order Products:", JSON.stringify(order.products, null, 2));

//         // Update order payment status
//         if (!order.isPaid) {
//           order.isPaid = true;
//           order.paidAt = new Date();
//           order.PaymentID = session.payment_intent;
//           order.orderStatus = "Confirmed";
//         }

//         // Update offers to Sold
//         const offerIds = order.products
//           .filter((item) => item.offerId)
//           .map((item) => item.offerId.toString());
//         console.log("Offer IDs found:", offerIds);
//         if (offerIds.length > 0) {
//           try {
//             const updateResult = await Offer.updateMany(
//               { _id: { $in: offerIds.map(id => new mongoose.Types.ObjectId(id)) } },
//               {
//                 $set: {
//                   checkoutStatus: "Sold",
//                   soldTo: userId,
//                   status: "Sold"
//                 }
//               }
//             );
//             console.log("Offer Update Result:", updateResult);
//           } catch (error) {
//             console.error("Error updating Offer:", error);
//           }
//         } else {
//           console.log("No offerIds found in order.products");
//         }

//         // Update product status
//         for (const item of order.products) {
//           try {
//             const productUpdateResult = await Product.findByIdAndUpdate(
//               item.product,
//               {
//                 $set: { "approval.status": "Sold", soldTo: userId },
//                 $addToSet: { offers: item.offerId }
//               },
//               { new: true }
//             );
//             console.log("Product Updated:", productUpdateResult._id);
//           } catch (error) {
//             console.error("Error updating Product:", error);
//           }

//           // Notify other buyers with pending/accepted offers
//           const otherOffers = await Offer.find({
//             product: item.product,
//             _id: { $ne: item.offerId },
//             status: { $in: ["Pending", "Accepted"] },
//           });
//           for (const otherOffer of otherOffers) {
//             await new OfferNotification({
//               recipient: otherOffer.buyer,
//               message: `Sorry, ${item.productName} has been sold to someone else`,
//               type: "CheckoutFailed",
//               offer: otherOffer._id,
//               product: item.product,
//             }).save();
//             otherOffer.status = "Expired";
//             otherOffer.checkoutStatus = "NotCheckedOut";
//             await otherOffer.save();
//           }
//         }

//         await order.save();

//         // Clear cart only after successful payment
//         await Cart.findOneAndUpdate(
//           { user: userId },
//           { $set: { products: [], total: 0 } }
//         );

//         // Generate and send invoice
//         const invoiceNumber = await generateInvoiceNumber();
//         const pdfBuffer = await generateInvoicePDF({
//           ...order.toObject(),
//         });
//         const pdfUrl = await uploadToS3(pdfBuffer, `${invoiceNumber}.pdf`);

//         const invoice = new Invoice({
//           invoiceId: invoiceNumber,
//           order: order._id,
//           invoiceUrl: pdfUrl,
//         });
//         await invoice.save();

//         order.invoice = invoice._id;
//         await order.save();

//         const transporter = nodemailer.createTransport({
//           host: process.env.EMAIL_HOST,
//           port: process.env.EMAIL_PORT,
//           secure: true,
//           auth: {
//             user: process.env.EMAIL_USER,
//             pass: process.env.EMAIL_PASS,
//           },
//         });

//         const mailOptions = {
//           from: process.env.EMAIL_USER,
//           to: order.buyer.email,
//           subject: `Your Invoice - Order #${order._id}`,
//           text: `Dear ${order.buyerName},\n\nPlease find your invoice attached for Order #${order._id}.\nInvoice URL: ${pdfUrl}\n\nThank you for shopping with us!\nKuku Team`,
//           attachments: [
//             {
//               filename: `${invoiceNumber}.pdf`,
//               content: pdfBuffer,
//               contentType: "application/pdf",
//             },
//           ],
//         };

//         await transporter.sendMail(mailOptions);

//         res.status(200).json({
//           received: true,
//           invoice: { invoiceId: invoiceNumber, invoiceUrl: pdfUrl },
//         });
//       } catch (error) {
//         console.error("Error processing successful payment:", error);
//         res.status(500).json({ error: "Failed to process webhook" });
//       }
//       break;
//     }

//     case "checkout.session.async_payment_failed":
//     case "checkout.session.expired": {
//       const session = event.data.object;
//       const { orderId } = session.metadata;

//       try {
//         const order = await Order.findById(orderId);
//         if (!order) {
//           console.error("Order not found for ID:", orderId);
//           return res.status(404).send("Order not found");
//         }

//         if (!order.isPaid) {
//           order.orderStatus =
//             event.type === "checkout.session.async_payment_failed"
//               ? "Payment Failed"
//               : "Expired";
//           await order.save();

//           const offerIds = order.products
//             .filter((item) => item.offerId)
//             .map((item) => item.offerId.toString());
//           if (offerIds.length > 0) {
//             try {
//               const updateResult = await Offer.updateMany(
//                 { _id: { $in: offerIds.map(id => new mongoose.Types.ObjectId(id)) } },
//                 { $set: { checkoutStatus: "NotCheckedOut", status: "Expired" } }
//               );
//               console.log(`Reset offer statuses for ${offerIds} to NotCheckedOut, Result:`, updateResult);
//             } catch (error) {
//               console.error("Error resetting Offer statuses:", error);
//             }
//           }
//         } else {
//           console.log("Skipping expiry for paid order:", order._id);
//         }

//         res.status(200).json({ received: true });
//       } catch (error) {
//         console.error("Error processing webhook:", error);
//         res.status(500).json({ error: "Failed to process webhook" });
//       }
//       break;
//     }

//     default:
//       res.status(200).json({ received: true });
//   }
// };

//imp for rental and buy both (only rented date isssue)
// exports.handleWebhook = async (req, res) => {
//   const signature = req.headers["stripe-signature"];
//   let event;

//   try {
//     console.log("Webhook Request Received on port 5000: Verifying signature...");
//     event = stripe.webhooks.constructEvent(
//       req.body,
//       signature,
//       process.env.STRIPE_WEBHOOK_SECRET
//     );
//   } catch (err) {
//     console.error(`Webhook signature verification failed:`, err.message);
//     return res.status(400).send(`Webhook Error: ${err.message}`);
//   }

//   console.log("Webhook Event Received:", event.type);
//   console.log("Webhook Payload Metadata:", event.data.object.metadata);

//   switch (event.type) {
//     case "checkout.session.completed":
//     case "checkout.session.async_payment_succeeded": {
//       const session = event.data.object;
//       const { orderId, userId } = session.metadata;

//       try {
//         const order = await Order.findById(orderId)
//           .populate("buyer", "email name")
//           .populate({
//             path: "products.product",
//             populate: {
//               path: "size",
//               select: "sizeName",
//             },
//           });
//         if (!order) {
//           console.error("Order not found for ID:", orderId);
//           return res.status(404).send("Order not found");
//         }

//         console.log("Order Found:", order._id, "Is Paid:", order.isPaid);
//         console.log("Order Products:", JSON.stringify(order.products, null, 2));

//         // Update order payment status
//         if (!order.isPaid) {
//           order.isPaid = true;
//           order.paidAt = new Date();
//           order.PaymentID = session.payment_intent;
//           order.orderStatus = "Confirmed";
//         }

//         // Process each product in the order
//         for (const item of order.products) {
//           if (item.isRental) {
//             // Handle rental products
//             const rentalStartDate = new Date();
//             const rentalEndDate = new Date();
//             rentalEndDate.setHours(
//               rentalEndDate.getHours() + (item.rentalDurationHours || 24)
//             );

//             const productUpdateResult = await Product.findByIdAndUpdate(
//               item.product,
//               {
//                 $push: {
//                   rent: {
//                     rentedBy: userId,
//                     startDate: rentalStartDate,
//                     endDate: rentalEndDate,
//                     order: order._id,
//                     status: "Active",
//                   },
//                 },
//               },
//               { new: true }
//             );
//             console.log("Rental Product Updated:", productUpdateResult._id);
//           } else {
//             // Handle non-rental products (purchases or offers)
//             const offerIds = order.products
//               .filter((item) => item.offerId)
//               .map((item) => item.offerId.toString());
//             console.log("Offer IDs found:", offerIds);
//             if (offerIds.length > 0) {
//               try {
//                 const updateResult = await Offer.updateMany(
//                   { _id: { $in: offerIds.map((id) => new mongoose.Types.ObjectId(id)) } },
//                   {
//                     $set: {
//                       checkoutStatus: "Sold",
//                       soldTo: userId,
//                       status: "Sold",
//                     },
//                   }
//                 );
//                 console.log("Offer Update Result:", updateResult);
//               } catch (error) {
//                 console.error("Error updating Offer:", error);
//               }
//             }

//             const productUpdateResult = await Product.findByIdAndUpdate(
//               item.product,
//               {
//                 $set: { "approval.status": "Sold", soldTo: userId },
//                 $addToSet: { offers: item.offerId },
//               },
//               { new: true }
//             );
//             console.log("Product Updated:", productUpdateResult._id);

//             // Notify other buyers with pending/accepted offers for non-rental products
//             const otherOffers = await Offer.find({
//               product: item.product,
//               _id: { $ne: item.offerId },
//               status: { $in: ["Pending", "Accepted"] },
//             });
//             for (const otherOffer of otherOffers) {
//               await new OfferNotification({
//                 recipient: otherOffer.buyer,
//                 message: `Sorry, ${item.productName} has been sold to someone else`,
//                 type: "CheckoutFailed",
//                 offer: otherOffer._id,
//                 product: item.product,
//               }).save();
//               otherOffer.status = "Expired";
//               otherOffer.checkoutStatus = "NotCheckedOut";
//               await otherOffer.save();
//             }
//           }
//         }

//         await order.save();

//         // Clear cart only after successful payment
//         await Cart.findOneAndUpdate(
//           { user: userId },
//           { $set: { products: [], total: 0 } }
//         );

//         // Generate and send invoice
//         const invoiceNumber = await generateInvoiceNumber();
//         const pdfBuffer = await generateInvoicePDF({
//           ...order.toObject(),
//         });
//         const pdfUrl = await uploadToS3(pdfBuffer, `${invoiceNumber}.pdf`);

//         const invoice = new Invoice({
//           invoiceId: invoiceNumber,
//           order: order._id,
//           invoiceUrl: pdfUrl,
//         });
//         await invoice.save();

//         order.invoice = invoice._id;
//         await order.save();

//         const transporter = nodemailer.createTransport({
//           host: process.env.EMAIL_HOST,
//           port: process.env.EMAIL_PORT,
//           secure: true,
//           auth: {
//             user: process.env.EMAIL_USER,
//             pass: process.env.EMAIL_PASS,
//           },
//         });

//         const mailOptions = {
//           from: process.env.EMAIL_USER,
//           to: order.buyer.email,
//           subject: `Your Invoice - Order #${order._id}`,
//           text: `Dear ${order.buyerName},\n\nPlease find your invoice attached for Order #${order._id}.\nInvoice URL: ${pdfUrl}\n\nThank you for shopping with us!\nKuku Team`,
//           attachments: [
//             {
//               filename: `${invoiceNumber}.pdf`,
//               content: pdfBuffer,
//               contentType: "application/pdf",
//             },
//           ],
//         };

//         await transporter.sendMail(mailOptions);

//         res.status(200).json({
//           received: true,
//           invoice: { invoiceId: invoiceNumber, invoiceUrl: pdfUrl },
//         });
//       } catch (error) {
//         console.error("Error processing successful payment:", error);
//         res.status(500).json({ error: "Failed to process webhook" });
//       }
//       break;
//     }

//     case "checkout.session.async_payment_failed":
//     case "checkout.session.expired": {
//       const session = event.data.object;
//       const { orderId } = session.metadata;

//       try {
//         const order = await Order.findById(orderId);
//         if (!order) {
//           console.error("Order not found for ID:", orderId);
//           return res.status(404).send("Order not found");
//         }

//         if (!order.isPaid) {
//           order.orderStatus =
//             event.type === "checkout.session.async_payment_failed"
//               ? "Payment Failed"
//               : "Expired";
//           await order.save();

//           const offerIds = order.products
//             .filter((item) => item.offerId && !item.isRental)
//             .map((item) => item.offerId.toString());
//           if (offerIds.length > 0) {
//             try {
//               const updateResult = await Offer.updateMany(
//                 { _id: { $in: offerIds.map((id) => new mongoose.Types.ObjectId(id)) } },
//                 { $set: { checkoutStatus: "NotCheckedOut", status: "Expired" } }
//               );
//               console.log(`Reset offer statuses for ${offerIds} to NotCheckedOut, Result:`, updateResult);
//             } catch (error) {
//               console.error("Error resetting Offer statuses:", error);
//             }
//           }
//         } else {
//           console.log("Skipping expiry for paid order:", order._id);
//         }

//         res.status(200).json({ received: true });
//       } catch (error) {
//         console.error("Error processing webhook:", error);
//         res.status(500).json({ error: "Failed to process webhook" });
//       }
//       break;
//     }

//     default:
//       res.status(200).json({ received: true });
//   }
// };

exports.handleWebhook = async (req, res) => {
  const signature = req.headers["stripe-signature"];
  let event;

  try {
    console.log(
      "Webhook Request Received on port 5000: Verifying signature..."
    );
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error(`Webhook signature verification failed:`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  console.log("Webhook Event Received:", event.type);
  console.log("Webhook Payload Metadata:", event.data.object.metadata);

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      const { orderId, userId } = session.metadata;

      try {
        const order = await Order.findById(orderId)
          .populate("buyer", "email name")
          .populate({
            path: "products.product",
            populate: {
              path: "size",
              select: "sizeName",
            },
          });
        if (!order) {
          console.error("Order not found for ID:", orderId);
          return res.status(404).send("Order not found");
        }

        console.log("Order Found:", order._id, "Is Paid:", order.isPaid);
        console.log("Order Products:", JSON.stringify(order.products, null, 2));
        let oldStatus = order.orderStatus;
        // Update order payment status
        if (!order.isPaid) {
          order.isPaid = true;
          order.paidAt = new Date();
          order.PaymentID = session.payment_intent;
          order.orderStatus = "Confirmed";
        }

        // Process non-rental products (purchases or offers)
        for (const item of order.products) {
          if (!item.isRental) {
            // Handle non-rental products
            const offerIds = order.products
              .filter((item) => item.offerId)
              .map((item) => item.offerId.toString());
            console.log("Offer IDs found:", offerIds);
            if (offerIds.length > 0) {
              try {
                const updateResult = await Offer.updateMany(
                  {
                    _id: {
                      $in: offerIds.map(
                        (id) => new mongoose.Types.ObjectId(id)
                      ),
                    },
                  },
                  {
                    $set: {
                      checkoutStatus: "Sold",
                      soldTo: userId,
                      status: "Sold",
                    },
                  }
                );
                console.log("Offer Update Result:", updateResult);
              } catch (error) {
                console.error("Error updating Offer:", error);
              }
            }

            const productUpdateResult = await Product.findByIdAndUpdate(
              item.product,
              {
                $set: { "approval.status": "Sold", soldTo: userId },
                $addToSet: { offers: item.offerId },
              },
              { new: true }
            );
            console.log("Product Updated:", productUpdateResult._id);

            // Notify other buyers with pending/accepted offers for non-rental products
            const otherOffers = await Offer.find({
              product: item.product,
              _id: { $ne: item.offerId },
              status: { $in: ["Pending", "Accepted"] },
            });
            for (const otherOffer of otherOffers) {
              await new OfferNotification({
                recipient: otherOffer.buyer,
                message: `Sorry, ${item.productName} has been sold to someone else`,
                type: "CheckoutFailed",
                offer: otherOffer._id,
                product: item.product,
              }).save();
              otherOffer.status = "Expired";
              otherOffer.checkoutStatus = "NotCheckedOut";
              await otherOffer.save();
            }
          }
          // No rental updates here, as they are handled in rentCreateOrder
        }

        await order.save();

        if (oldStatus !== "Confirmed") {
          try {
            console.log(
              `🔔 Webhook: Triggering notification for payment success - Order ${orderId} Confirmed`
            );
            await sendOrderStatusNotification({
              orderId: order._id,
              status: "Confirmed",
            });
          } catch (notifError) {
            console.error("Webhook notification failed:", notifError);
          }
        }

        // Clear cart only after successful payment
        await Cart.findOneAndUpdate(
          { user: userId },
          { $set: { products: [], total: 0 } }
        );

        // Generate and send invoice
        const invoiceNumber = await generateInvoiceNumber();
        const pdfBuffer = await generateInvoicePDF({
          ...order.toObject(),
        });
        const pdfUrl = await uploadToS3(pdfBuffer, `${invoiceNumber}.pdf`);

        const invoice = new Invoice({
          invoiceId: invoiceNumber,
          order: order._id,
          invoiceUrl: pdfUrl,
        });
        await invoice.save();

        order.invoice = invoice._id;
        await order.save();

        const transporter = nodemailer.createTransport({
          host: process.env.EMAIL_HOST,
          port: process.env.EMAIL_PORT,
          secure: true,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: order.buyer.email,
          subject: `Your Invoice - Order #${order._id}`,
          text: `Dear ${order.buyerName},\n\nPlease find your invoice attached for Order #${order._id}.\nInvoice URL: ${pdfUrl}\n\nThank you for shopping with us!\nKuku Team`,
          attachments: [
            {
              filename: `${invoiceNumber}.pdf`,
              content: pdfBuffer,
              contentType: "application/pdf",
            },
          ],
        };

        await transporter.sendMail(mailOptions);

        res.status(200).json({
          received: true,
          invoice: { invoiceId: invoiceNumber, invoiceUrl: pdfUrl },
        });
      } catch (error) {
        console.error("Error processing successful payment:", error);
        res.status(500).json({ error: "Failed to process webhook" });
      }
      break;
    }

    case "checkout.session.async_payment_failed":
    case "checkout.session.expired": {
      const session = event.data.object;
      const { orderId } = session.metadata;

      try {
        const order = await Order.findById(orderId);
        if (!order) {
          console.error("Order not found for ID:", orderId);
          return res.status(404).send("Order not found");
        }

        if (!order.isPaid) {
          order.orderStatus =
            event.type === "checkout.session.async_payment_failed"
              ? "Payment Failed"
              : "Expired";
          await order.save();

          const offerIds = order.products
            .filter((item) => item.offerId && !item.isRental)
            .map((item) => item.offerId.toString());
          if (offerIds.length > 0) {
            try {
              const updateResult = await Offer.updateMany(
                {
                  _id: {
                    $in: offerIds.map((id) => new mongoose.Types.ObjectId(id)),
                  },
                },
                { $set: { checkoutStatus: "NotCheckedOut", status: "Expired" } }
              );
              console.log(
                `Reset offer statuses for ${offerIds} to NotCheckedOut, Result:`,
                updateResult
              );
            } catch (error) {
              console.error("Error resetting Offer statuses:", error);
            }
          }
        } else {
          console.log("Skipping expiry for paid order:", order._id);
        }

        res.status(200).json({ received: true });
      } catch (error) {
        console.error("Error processing webhook:", error);
        res.status(500).json({ error: "Failed to process webhook" });
      }
      break;
    }

    default:
      res.status(200).json({ received: true });
  }
};
