const Order = require("../models/order");
const User = require("../models/user");
const Cart = require("../models/cart");
const Coupon = require("../models/coupon");
const Product = require("../models/product"); // Added Product model
const CO2 = require("../models/co2Model");
const Offer = require("../models/offer");
const OfferNotification = require("../models/offerNotification");
const mongoose = require("mongoose");
const Shipment = require("../models/Shipment");
const ShipmentLink = require("../models/shipmentLink"); // Import ShipmentLink model
const stripe = require("stripe");
const stripeInstance = stripe(process.env.STRIPE_SECRET_KEY);
const axios = require("axios");
const Warehouse = require("../models/warehouseAddress");
const {
  notifyQualityFail,
  notifyReverseShipment,
} = require("../utils/notificationService");

const { sendOrderStatusNotification } = require("./firebaseNotificationController");

require("dotenv").config();

const co2Data = {
  Tops: { emitted: 6.5, saved: 5.33 },
  Bottoms: { emitted: 11.5, saved: 9.43 },
  "Hoodies & Sweatshirts": { emitted: 17, saved: 13.94 },
  Outerwear: { emitted: 32, saved: 26.24 },
  Denim: { emitted: 20, saved: 16.4 },
  "Co-Ords": { emitted: 9, saved: 7.38 },
  Sweaters: { emitted: 17, saved: 13.94 },
  Suits: { emitted: 25, saved: 20.5 },
  Sleepwear: { emitted: 8, saved: 6.56 },
  Swimwear: { emitted: 5, saved: 4.1 },
  "Dresses & Jumpsuits": { emitted: 20, saved: 16.4 },
  "Arabian Wear": { emitted: 18, saved: 14.76 },
  Beachwear: { emitted: 5, saved: 4.1 },
  "Party Wear": { emitted: 25, saved: 20.5 },
  Wedding: { emitted: 50, saved: 41 },
  Maternity: { emitted: 10, saved: 8.2 },
  Activewear: { emitted: 9, saved: 7.38 },
  "Sleep & Lounge": { emitted: 8, saved: 6.56 },
};

// exports.createOrder = async (req, res) => {
//   const userId = req.user._id;

//   try {
//     // Validate required fields
//     if (!req.body.products || req.body.products.length === 0) {
//       return res
//         .status(400)
//         .json({ message: "At least one product is required" });
//     }

//     if (!req.body.shippingAddress) {
//       return res.status(400).json({ message: "Shipping address is required" });
//     }

//     const user = await User.findById(userId).select("name email");
//     if (!user) return res.status(404).json({ message: "User not found" });

//     // Calculate totalAmount from products
//     const totalAmount = req.body.products.reduce(
//       (acc, item) => acc + item.price * item.quantity,
//       0
//     );

//     // Handle discount and finalAmount
//     let finalAmount = totalAmount;
//     const discount = req.body.discount || 0;
//     const couponCode = req.body.couponCode || null;

//     if (couponCode) {
//       const coupon = await Coupon.findOne({ code: couponCode });
//       if (!coupon)
//         return res.status(400).json({ message: "Invalid coupon code" });

//       const currentDate = new Date();
//       const startDate = new Date(coupon.startDate);
//       const endDate = new Date(coupon.endDate);

//       if (
//         !coupon.isActive ||
//         currentDate < startDate ||
//         currentDate > endDate
//       ) {
//         return res
//           .status(400)
//           .json({ message: "Coupon has expired or is not active" });
//       }

//       if (coupon.usedCount >= coupon.usageLimit) {
//         return res.status(400).json({ message: "Coupon usage limit exceeded" });
//       }

//       if (totalAmount < coupon.minPurchase) {
//         return res.status(400).json({
//           message: `Minimum purchase of AED ${coupon.minPurchase} required`,
//         });
//       }

//       let calculatedDiscount;
//       if (coupon.discountType === "Percentage") {
//         calculatedDiscount = (totalAmount * coupon.discountValue) / 100;
//         calculatedDiscount = Number(
//           Math.min(
//             calculatedDiscount,
//             coupon.maxDiscount || calculatedDiscount
//           ).toFixed(2)
//         );
//       } else if (coupon.discountType === "Fixed") {
//         calculatedDiscount = Number(
//           Math.min(coupon.discountValue, totalAmount).toFixed(2)
//         );
//       } else {
//         return res
//           .status(400)
//           .json({ message: "Invalid coupon discount type" });
//       }

//       if (discount !== calculatedDiscount)
//         return res.status(400).json({ message: "Discount amount mismatch" });

//       finalAmount = totalAmount - calculatedDiscount;
//     } else if (discount > 0) {
//       finalAmount = totalAmount - discount;
//     }

//     if (finalAmount < 0)
//       return res
//         .status(400)
//         .json({ message: "Final amount cannot be negative" });

//     // Override req.body.finalAmount with calculated finalAmount to ensure consistency
//     req.body.finalAmount = finalAmount;

//     // Create a new order
//     const newOrder = new Order({
//       ...req.body,
//       buyer: userId,
//       buyerName: user.name,
//       paymentMethod: req.body.paymentMethod || "Credit Card",
//       isPaid: false,
//       totalAmount,
//       discount,
//       couponCode,
//       finalAmount, // Use the calculated finalAmount
//     });

//     const savedOrder = await newOrder.save();

//     let shippingAddressId = req.body.shippingAddress;
//     if (!mongoose.Types.ObjectId.isValid(shippingAddressId)) {
//       // If new address is provided, create it
//       const newAddress = new Address({
//         ...req.body.shippingAddress,
//         user: userId,
//       });
//       const savedAddress = await newAddress.save();
//       shippingAddressId = savedAddress._id;
//     }

//     await User.findByIdAndUpdate(
//       userId,
//       {
//         $push: { orders: savedOrder._id },
//         $addToSet: { shippingAddress: shippingAddressId },
//       },
//       { new: true }
//     );

//     savedOrder.shippingAddress = shippingAddressId;
//     await savedOrder.save();

//     // Get current month and year
//     const monthYear = new Date().toLocaleString("default", {
//       month: "long",
//       year: "numeric",
//     });

//     // Fetch all products to get categories and sellers
//     const productIds = req.body.products.map((p) => p.product);
//     const fetchedProducts = await Product.find({ _id: { $in: productIds } });

//     // Calculate CO2 for each product and create entries
//     let totalOrderCo2Saved = 0;
//     let totalOrderCo2Emitted = 0;

//     for (const product of req.body.products) {
//       const fetchedProduct = fetchedProducts.find(
//         (p) => p._id.toString() === product.product.toString()
//       );
//       const categoryName = fetchedProduct?.category?.categoryName || "Tops";
//       const co2Info = {
//         emitted:
//           fetchedProduct?.co2Footprint?.emitted ||
//           co2Data[categoryName]?.emitted ||
//           6.5,
//         saved:
//           fetchedProduct?.co2Footprint?.saved ||
//           co2Data[categoryName]?.saved ||
//           5.33,
//       };
//       const co2Emitted = co2Info.emitted * product.quantity;
//       const co2Saved = co2Info.saved * product.quantity;

//       if (product.isRental) co2Saved *= 0.8; // 20% less savings for rentals

//       totalOrderCo2Saved += co2Saved;
//       totalOrderCo2Emitted += co2Emitted;

//       // CO2 entry for buyer (purchase)
//       await CO2.create({
//         orderId: savedOrder._id,
//         userId: userId,
//         co2Saved: co2Saved,
//         co2Emitted: co2Emitted,
//         category: categoryName,
//         monthYear,
//         type: "purchase",
//       });

//       // CO2 entry for seller (sell) - Enhanced validation
//       const sellerId = fetchedProduct?.seller;
//       console.log(`Product: ${product.product}, SellerId: ${sellerId}`); // Debug log
//       if (
//         sellerId &&
//         mongoose.Types.ObjectId.isValid(sellerId) &&
//         sellerId.toString() !== userId.toString()
//       ) {
//         const seller = await User.findById(sellerId);
//         if (seller) {
//           await CO2.create({
//             orderId: savedOrder._id,
//             userId: sellerId,
//             co2Saved: co2Saved,
//             co2Emitted: co2Emitted,
//             category: categoryName,
//             monthYear,
//             type: "sell",
//           });
//         } else {
//           console.log(
//             `Invalid sellerId: ${sellerId} for product ${product.product}`
//           );
//         }
//       }
//     }

//     // Update Order with total CO2 data
//     await Order.findByIdAndUpdate(savedOrder._id, {
//       co2Saved: totalOrderCo2Saved,
//       co2Emitted: totalOrderCo2Emitted,
//       category:
//         req.body.products.length > 0
//           ? (
//               await Product.findById(req.body.products[0].product)
//             )?.category?.categoryName || "Mixed"
//           : "Mixed",
//     });

//     // Update buyer CO2 savings
//     const buyerUpdate = await User.findById(userId);
//     if (buyerUpdate) {
//       const existingMonth = buyerUpdate.co2savings.monthlyCo2Savings.find(
//         (m) => m.monthYear === monthYear
//       );
//       if (existingMonth) existingMonth.co2Saved += totalOrderCo2Saved;
//       else
//         buyerUpdate.co2savings.monthlyCo2Savings.push({
//           monthYear,
//           co2Saved: totalOrderCo2Saved,
//         });
//       buyerUpdate.co2savings.totalCo2Saved += totalOrderCo2Saved;
//       buyerUpdate.co2savings.lastUpdated = new Date();
//       await buyerUpdate.save();
//     }

//     // Update sellers' CO2 savings - Optimized logic
//     const uniqueSellerIds = [
//       ...new Set(fetchedProducts.map((p) => p.seller)),
//     ].filter(
//       (s) =>
//         s &&
//         mongoose.Types.ObjectId.isValid(s) &&
//         s.toString() !== userId.toString()
//     );
//     for (const sellerId of uniqueSellerIds) {
//       const seller = await User.findById(sellerId);
//       if (seller) {
//         const sellerProducts = req.body.products.filter(
//           (p) =>
//             fetchedProducts
//               .find((fp) => fp._id.toString() === p.product.toString())
//               ?.seller?.toString() === sellerId.toString()
//         );
//         let sellerCo2Saved = 0;
//         for (const p of sellerProducts) {
//           const fetchedProduct = fetchedProducts.find(
//             (fp) => fp._id.toString() === p.product.toString()
//           );
//           const categoryName = fetchedProduct?.category?.categoryName || "Tops";
//           const co2Info = {
//             saved:
//               fetchedProduct?.co2Footprint?.saved ||
//               co2Data[categoryName]?.saved ||
//               5.33,
//           };
//           sellerCo2Saved += co2Info.saved * p.quantity * (p.isRental ? 0.8 : 1);
//         }
//         console.log(`Seller: ${sellerId}, Calculated CO2: ${sellerCo2Saved}`); // Debug log

//         const existingMonth = seller.co2savings.monthlyCo2Savings.find(
//           (m) => m.monthYear === monthYear
//         );
//         if (existingMonth) existingMonth.co2Saved += sellerCo2Saved;
//         else
//           seller.co2savings.monthlyCo2Savings.push({
//             monthYear,
//             co2Saved: sellerCo2Saved,
//           });
//         seller.co2savings.totalCo2Saved += sellerCo2Saved;
//         seller.co2savings.lastUpdated = new Date();
//         await seller.save();
//       }
//     }

//     // Update coupon usage if applicable
//     if (couponCode)
//       await Coupon.updateOne({ code: couponCode }, { $inc: { usedCount: 1 } });

//     // Get productIds to remove from cart
//     const orderedProductIds = req.body.products.map((item) =>
//       item.product.toString()
//     );
//     const userCart = await Cart.findOne({ user: userId });
//     if (userCart) {
//       userCart.products = userCart.products.filter(
//         (item) => !orderedProductIds.includes(item.productId.toString())
//       );
//       userCart.total = userCart.products.reduce(
//         (acc, item) => acc + (item.subtotal || 0),
//         0
//       );
//       await userCart.save();
//     }

//     res.status(201).json({
//       message: "Order created successfully",
//       order: savedOrder,
//       co2Data: {
//         co2Saved: totalOrderCo2Saved,
//         co2Emitted: totalOrderCo2Emitted,
//         category:
//           (await Product.findById(req.body.products[0].product))?.category
//             ?.categoryName || "Mixed",
//       },
//       updatedCart: userCart || null,
//     });
//   } catch (error) {
//     console.error("Error creating order:", error);
//     res.status(500).json({
//       message: "Error while creating order",
//       error: error.message,
//       stack: error.stack,
//     });
//   }
// };

exports.createOrder = async (req, res) => {
  const userId = req.user._id;

  try {
    // Validate required fields
    if (!req.body.products || req.body.products.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one product is required" });
    }

    if (!req.body.shippingAddress) {
      return res.status(400).json({ message: "Shipping address is required" });
    }

    const user = await User.findById(userId).select("name email");
    if (!user) return res.status(404).json({ message: "User not found" });

    // Calculate totalAmount from products
    const totalAmount = req.body.products.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0
    );

    // Handle discount and finalAmount
    let finalAmount = totalAmount;
    const discount = req.body.discount || 0;
    const couponCode = req.body.couponCode || null;

    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode });
      if (!coupon)
        return res.status(400).json({ message: "Invalid coupon code" });

      const currentDate = new Date();
      const startDate = new Date(coupon.startDate);
      const endDate = new Date(coupon.endDate);

      if (
        !coupon.isActive ||
        currentDate < startDate ||
        currentDate > endDate
      ) {
        return res
          .status(400)
          .json({ message: "Coupon has expired or is not active" });
      }

      if (coupon.usedCount >= coupon.usageLimit) {
        return res.status(400).json({ message: "Coupon usage limit exceeded" });
      }

      if (totalAmount < coupon.minPurchase) {
        return res.status(400).json({
          message: `Minimum purchase of AED ${coupon.minPurchase} required`,
        });
      }

      let calculatedDiscount;
      if (coupon.discountType === "Percentage") {
        calculatedDiscount = (totalAmount * coupon.discountValue) / 100;
        calculatedDiscount = Number(
          Math.min(
            calculatedDiscount,
            coupon.maxDiscount || calculatedDiscount
          ).toFixed(2)
        );
      } else if (coupon.discountType === "Fixed") {
        calculatedDiscount = Number(
          Math.min(coupon.discountValue, totalAmount).toFixed(2)
        );
      } else {
        return res
          .status(400)
          .json({ message: "Invalid coupon discount type" });
      }

      if (discount !== calculatedDiscount)
        return res.status(400).json({ message: "Discount amount mismatch" });

      finalAmount = totalAmount - calculatedDiscount;
    } else if (discount > 0) {
      finalAmount = totalAmount - discount;
    }

    if (finalAmount < 0)
      return res
        .status(400)
        .json({ message: "Final amount cannot be negative" });

    // Override req.body.finalAmount with calculated finalAmount to ensure consistency
    req.body.finalAmount = finalAmount;

    // Create a new order
    const newOrder = new Order({
      ...req.body,
      buyer: userId,
      buyerName: user.name,
      paymentMethod: req.body.paymentMethod || "Credit Card",
      isPaid: false,
      totalAmount,
      discount,
      couponCode,
      finalAmount, // Use the calculated finalAmount
    });

    const savedOrder = await newOrder.save();

    let shippingAddressId = req.body.shippingAddress;
    if (!mongoose.Types.ObjectId.isValid(shippingAddressId)) {
      // If new address is provided, create it
      const newAddress = new Address({
        ...req.body.shippingAddress,
        user: userId,
      });
      const savedAddress = await newAddress.save();
      shippingAddressId = savedAddress._id;
    }

    await User.findByIdAndUpdate(
      userId,
      {
        $push: { orders: savedOrder._id },
        $addToSet: { shippingAddress: shippingAddressId },
      },
      { new: true }
    );

    savedOrder.shippingAddress = shippingAddressId;
    await savedOrder.save();

    // Get current month and year
    const monthYear = new Date().toLocaleString("default", {
      month: "long",
      year: "numeric",
    });

    // Fetch all products to get categories and sellers
    const productIds = req.body.products.map((p) => p.product);
    const fetchedProducts = await Product.find({ _id: { $in: productIds } });

    // Calculate CO2 for each product and create entries
    let totalOrderCo2Saved = 0;
    let totalOrderCo2Emitted = 0;

    for (const product of req.body.products) {
      const fetchedProduct = fetchedProducts.find(
        (p) => p._id.toString() === product.product.toString()
      );
      const categoryName = fetchedProduct?.category?.categoryName || "Tops";
      const co2Info = {
        emitted:
          fetchedProduct?.co2Footprint?.emitted ||
          co2Data[categoryName]?.emitted ||
          6.5,
        saved:
          fetchedProduct?.co2Footprint?.saved ||
          co2Data[categoryName]?.saved ||
          5.33,
      };
      const co2Emitted = co2Info.emitted * product.quantity;
      const co2Saved = co2Info.saved * product.quantity;

      if (product.isRental) co2Saved *= 0.8; // 20% less savings for rentals

      totalOrderCo2Saved += co2Saved;
      totalOrderCo2Emitted += co2Emitted;

      // CO2 entry for buyer (purchase)
      await CO2.create({
        orderId: savedOrder._id,
        userId: userId,
        co2Saved: co2Saved,
        co2Emitted: co2Emitted,
        category: categoryName,
        monthYear,
        type: "purchase",
      });

      // CO2 entry for seller (sell) - Enhanced validation
      const sellerId = fetchedProduct?.seller;
      console.log(`Product: ${product.product}, SellerId: ${sellerId}`); // Debug log
      if (
        sellerId &&
        mongoose.Types.ObjectId.isValid(sellerId) &&
        sellerId.toString() !== userId.toString()
      ) {
        const seller = await User.findById(sellerId);
        if (seller) {
          await CO2.create({
            orderId: savedOrder._id,
            userId: sellerId,
            co2Saved: co2Saved,
            co2Emitted: co2Emitted,
            category: categoryName,
            monthYear,
            type: "sell",
          });
        } else {
          console.log(
            `Invalid sellerId: ${sellerId} for product ${product.product}`
          );
        }
      }
    }

    // Update Order with total CO2 data
    await Order.findByIdAndUpdate(savedOrder._id, {
      co2Saved: totalOrderCo2Saved,
      co2Emitted: totalOrderCo2Emitted,
      category:
        req.body.products.length > 0
          ? (
              await Product.findById(req.body.products[0].product)
            )?.category?.categoryName || "Mixed"
          : "Mixed",
    });

    // Update buyer CO2 savings
    const buyerUpdate = await User.findById(userId);
    if (buyerUpdate) {
      const existingMonth = buyerUpdate.co2savings.monthlyCo2Savings.find(
        (m) => m.monthYear === monthYear
      );
      if (existingMonth){ 
        existingMonth.co2Saved += totalOrderCo2Saved;
        existingMonth.co2Emitted += totalOrderCo2Emitted;
      }
      else
        buyerUpdate.co2savings.monthlyCo2Savings.push({
          monthYear,
          co2Saved: totalOrderCo2Saved,
          co2Emitted: totalOrderCo2Emitted,
        });
      buyerUpdate.co2savings.totalCo2Saved += totalOrderCo2Saved;
      buyerUpdate.co2savings.totalCo2Emitted += totalOrderCo2Emitted;
      buyerUpdate.co2savings.lastUpdated = new Date();
      await buyerUpdate.save();
    }

    // Update sellers' CO2 savings - Optimized logic
    const uniqueSellerIds = [
      ...new Set(fetchedProducts.map((p) => p.seller)),
    ].filter(
      (s) =>
        s &&
        mongoose.Types.ObjectId.isValid(s) &&
        s.toString() !== userId.toString()
    );
    for (const sellerId of uniqueSellerIds) {
      const seller = await User.findById(sellerId);
      if (seller) {
        const sellerProducts = req.body.products.filter(
          (p) =>
            fetchedProducts
              .find((fp) => fp._id.toString() === p.product.toString())
              ?.seller?.toString() === sellerId.toString()
        );
        let sellerCo2Saved = 0;
        for (const p of sellerProducts) {
          const fetchedProduct = fetchedProducts.find(
            (fp) => fp._id.toString() === p.product.toString()
          );
          const categoryName = fetchedProduct?.category?.categoryName || "Tops";
          const co2Info = {
            saved:
              fetchedProduct?.co2Footprint?.saved ||
              co2Data[categoryName]?.saved ||
              5.33,
          };
          sellerCo2Saved += co2Info.saved * p.quantity * (p.isRental ? 0.8 : 1);
        }
        console.log(`Seller: ${sellerId}, Calculated CO2: ${sellerCo2Saved}`); // Debug log

        const existingMonth = seller.co2savings.monthlyCo2Savings.find(
          (m) => m.monthYear === monthYear
        );
        if (existingMonth) existingMonth.co2Saved += sellerCo2Saved;
        else
          seller.co2savings.monthlyCo2Savings.push({
            monthYear,
            co2Saved: sellerCo2Saved,
          });
        seller.co2savings.totalCo2Saved += sellerCo2Saved;
        seller.co2savings.lastUpdated = new Date();
        await seller.save();
      }
    }

    // Update coupon usage if applicable
    if (couponCode)
      await Coupon.updateOne({ code: couponCode }, { $inc: { usedCount: 1 } });

    // Get productIds to remove from cart
    const orderedProductIds = req.body.products.map((item) =>
      item.product.toString()
    );
    const userCart = await Cart.findOne({ user: userId });
    if (userCart) {
      userCart.products = userCart.products.filter(
        (item) => !orderedProductIds.includes(item.productId.toString())
      );
      userCart.total = userCart.products.reduce(
        (acc, item) => acc + (item.subtotal || 0),
        0
      );
      await userCart.save();
    }

    res.status(201).json({
      message: "Order created successfully",
      order: savedOrder,
      co2Data: {
        co2Saved: totalOrderCo2Saved,
        co2Emitted: totalOrderCo2Emitted,
        category:
          (await Product.findById(req.body.products[0].product))?.category
            ?.categoryName || "Mixed",
      },
      updatedCart: userCart || null,
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({
      message: "Error while creating order",
      error: error.message,
      stack: error.stack,
    });
  }
};


exports.rentCreateOrder = async (req, res) => {
  const userId = req.user._id;
  console.log("Order Creation Payload:", req.body);

  try {
    // Validate required fields
    if (!req.body.products || req.body.products.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one product is required" });
    }

    if (!req.body.shippingAddress) {
      return res.status(400).json({ message: "Shipping address is required" });
    }

    const user = await User.findById(userId).select("name email");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Validate and calculate rental details
    let totalAmount = 0;
    let depositAmount = 0;
    const updatedProducts = [];

    for (const item of req.body.products) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res
          .status(404)
          .json({ message: `Product ${item.product} not found` });
      }

      console.log(`Product Data for ${product.name}:`, {
        price: product.price,
        pricePerDay: product.pricePerDay,
        // pricePerHour: product.pricePerHour,
        deposit: product.deposit,
        openToRent: product.openToRent,
      });

      if (item.isRental) {
        // Validate price > 500 AED for rental products
        if (product.price <= 500) {
          return res.status(400).json({
            message: `Rental product ${product.name} must have price above 500 AED`,
          });
        }

        // Validate rental duration
        if (!item.rentalDurationHours || item.rentalDurationHours <= 0) {
          return res
            .status(400)
            .json({ message: "Rental duration in hours is required" });
        }

        // Validate pricePerDay and pricePerHour
        if (
          !product.pricePerDay ||
          // !product.pricePerHour ||
          isNaN(product.pricePerDay)
          // isNaN(product.pricePerHour)
        ) {
          return res.status(400).json({
            message: `Product ${product.name} is missing or has invalid pricePerDay or pricePerHour`,
          });
        }

        // Check for overlapping rentals INCLUDING BUFFER TIME
        const start = new Date(req.body.startDate);
        const end = new Date(req.body.endDate);

        // Add buffer time: 1 day before start and 1 day after end
        const bufferStart = new Date(start);
        bufferStart.setDate(bufferStart.getDate() - 1);

        const bufferEnd = new Date(end);
        bufferEnd.setDate(bufferEnd.getDate() + 1);

        const existingRentals = product.rent.filter(
          (r) =>
            r.status === "Active" &&
            // Check if the requested period (including buffer) overlaps with existing rentals
            new Date(r.startDate) < bufferEnd &&
            new Date(r.endDate) > bufferStart
        );

        if (existingRentals.length > 0) {
          return res.status(400).json({
            message: `Product is already rented for the selected period. Please choose different dates.`,
            conflictingDates: existingRentals.map((r) => ({
              start: r.startDate,
              end: r.endDate,
            })),
          });
        }

        // Calculate rental pricing
        const basePrice = product.pricePerDay * item.quantity;
        // const hoursOver24 = Math.max(0, item.rentalDurationHours - 24);
        // const overagePrice = hoursOver24 * product.pricePerHour * item.quantity;
        // const totalProductPrice = basePrice + overagePrice;
        const totalProductPrice = basePrice;

        if (isNaN(totalProductPrice)) {
          return res.status(400).json({
            message: `Invalid pricing calculated for product ${product.name}`,
          });
        }

        totalAmount += totalProductPrice;
        depositAmount += (product.deposit || 0) * item.quantity;

        updatedProducts.push({
          product: item.product,
          productName: product.name,
          quantity: item.quantity,
          price: totalProductPrice,
          size: item.size || product.size,
          isRental: true,
          rentalDurationHours: item.rentalDurationHours,
          rentalBasePrice: basePrice,
          // rentalOveragePrice: overagePrice,
        });
      } else {
        // Non-rental product
        if (!item.price || isNaN(item.price)) {
          return res.status(400).json({
            message: `Invalid price for non-rental product ${product.name}`,
          });
        }
        totalAmount += item.price * item.quantity;
        updatedProducts.push({
          product: item.product,
          productName: product.name,
          quantity: item.quantity,
          price: item.price,
          size: item.size || product.size,
          isRental: false,
        });
      }
    }

    // Handle discount and finalAmount
    let finalAmount = totalAmount;
    const discount = req.body.discount || 0;
    const couponCode = req.body.couponCode || null;

    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode });
      if (!coupon) {
        return res.status(400).json({ message: "Invalid coupon code" });
      }

      const currentDate = new Date();
      const startDate = new Date(coupon.startDate);
      const endDate = new Date(coupon.endDate);

      if (
        !coupon.isActive ||
        currentDate < startDate ||
        currentDate > endDate
      ) {
        return res
          .status(400)
          .json({ message: "Coupon has expired or is not active" });
      }

      if (coupon.usedCount >= coupon.usageLimit) {
        return res.status(400).json({ message: "Coupon usage limit exceeded" });
      }

      if (totalAmount < coupon.minPurchase) {
        return res.status(400).json({
          message: `Minimum purchase of AED ${coupon.minPurchase} required`,
        });
      }

      let calculatedDiscount;
      if (coupon.discountType === "Percentage") {
        calculatedDiscount = (totalAmount * coupon.discountValue) / 100;
        calculatedDiscount = Number(
          Math.min(
            calculatedDiscount,
            coupon.maxDiscount || calculatedDiscount
          ).toFixed(2)
        );
      } else if (coupon.discountType === "Fixed") {
        calculatedDiscount = Number(
          Math.min(coupon.discountValue, totalAmount).toFixed(2)
        );
      } else {
        return res
          .status(400)
          .json({ message: "Invalid coupon discount type" });
      }

      if (discount !== calculatedDiscount) {
        return res.status(400).json({ message: "Discount amount mismatch" });
      }

      finalAmount = totalAmount - discount;
    } else if (discount > 0) {
      finalAmount = totalAmount - discount;
    }

    if (finalAmount < 0) {
      return res
        .status(400)
        .json({ message: "Final amount cannot be negative" });
    }

    if (isNaN(totalAmount) || isNaN(depositAmount) || isNaN(finalAmount)) {
      return res
        .status(400)
        .json({ message: "Invalid pricing data calculated" });
    }

    // Create a new order
    const newOrder = new Order({
      ...req.body,
      buyer: userId,
      buyerName: user.name,
      products: updatedProducts,
      paymentMethod: req.body.paymentMethod || "Credit Card",
      isPaid: false,
      totalAmount,
      depositAmount,
      discount,
      couponCode,
      finalAmount: finalAmount + depositAmount,
      pickupLocation: req.body.shippingAddress,
    });

    const savedOrder = await newOrder.save();

    let shippingAddressId = req.body.shippingAddress;
    if (!mongoose.Types.ObjectId.isValid(shippingAddressId)) {
      // If new address is provided, create it
      const newAddress = new Address({
        ...req.body.shippingAddress,
        user: userId,
      });
      const savedAddress = await newAddress.save();
      shippingAddressId = savedAddress._id;
    }

    await User.findByIdAndUpdate(
      userId,
      {
        $push: { orders: savedOrder._id },
        $addToSet: { shippingAddress: shippingAddressId },
      },
      { new: true }
    );

    savedOrder.shippingAddress = shippingAddressId;
    await savedOrder.save();

    // Update Product.rent array for rental products - ONLY ADD THE ACTUAL RENTAL PERIOD
    for (const item of updatedProducts) {
      if (item.isRental) {
        // Double-check for conflicts before adding to rent array
        const product = await Product.findById(item.product);
        const start = new Date(req.body.startDate);
        const end = new Date(req.body.endDate);

        // Add buffer for conflict checking
        const bufferStart = new Date(start);
        bufferStart.setDate(bufferStart.getDate() - 1);

        const bufferEnd = new Date(end);
        bufferEnd.setDate(bufferEnd.getDate() + 1);

        const existingRentals = product.rent.filter(
          (r) =>
            r.status === "Active" &&
            new Date(r.startDate) < bufferEnd &&
            new Date(r.endDate) > bufferStart
        );

        if (existingRentals.length > 0) {
          // Rollback the order if conflict found
          await Order.findByIdAndDelete(savedOrder._id);
          return res.status(400).json({
            message: "Product became unavailable during booking process",
          });
        }

        // Add ONLY the actual rental period (NOT the buffer dates)
        const rentalUpdate = await Product.findByIdAndUpdate(
          item.product,
          {
            $push: {
              rent: {
                rentedBy: userId,
                startDate: req.body.startDate, // Actual booking dates
                endDate: req.body.endDate, // Actual booking dates
                status: "Active",
                order: savedOrder._id,
              },
            },
          },
          { new: true }
        );

        if (!rentalUpdate) {
          console.error(
            `Failed to add rental entry for product ${item.product}`
          );
          // Rollback order if rental update fails
          await Order.findByIdAndDelete(savedOrder._id);
          return res
            .status(500)
            .json({ message: "Failed to update product rental status" });
        }
      }
    }

    // Update coupon usage
    if (couponCode) {
      await Coupon.updateOne({ code: couponCode }, { $inc: { usedCount: 1 } });
    }

    // Clear cart
    const orderedProductIds = req.body.products.map((item) =>
      item.product.toString()
    );
    const userCart = await Cart.findOne({ user: userId });
    if (userCart) {
      userCart.products = userCart.products.filter(
        (item) => !orderedProductIds.includes(item.productId.toString())
      );
      userCart.total = userCart.products.reduce(
        (acc, item) => acc + (item.subtotal || 0),
        0
      );
      await userCart.save();
    }

    res.status(201).json({
      message: "Order created successfully",
      order: savedOrder,
      updatedCart: userCart || null,
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({
      message: "Error while creating order",
      error: error.message,
      stack: error.stack,
    });
  }
};

exports.RentedRefundDeposit = async (req, res) => {
  const orderId = req.params.id; // Define orderId at function scope
  try {
    console.log("Processing refund for order:", orderId);

    const order = await Order.findById(orderId).populate("buyer", "email name");
    if (!order) {
      console.log("Order not found:", orderId);
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    if (!order.products.some((p) => p.isRental)) {
      console.log("Not a rented order:", orderId);
      return res
        .status(400)
        .json({ success: false, message: "Not a rented order" });
    }

    if (order.orderStatus !== "Rented Return Delivered") {
      console.log("Order not in Return Delivered status:", order.orderStatus);
      return res.status(400).json({
        success: false,
        message: "Order must be returned and delivered to refund deposit",
      });
    }

    if (order.depositRefunded) {
      console.log("Deposit already refunded for order:", orderId);
      return res
        .status(400)
        .json({ success: false, message: "Deposit already refunded" });
    }

    const paymentIntentId = order.PaymentID;
    if (!paymentIntentId) {
      console.log("No payment ID found for order:", orderId);
      return res.status(400).json({
        success: false,
        message: "No payment ID found for this order",
      });
    }

    // Check if refund already exists
    const refunds = await stripeInstance.refunds.list({
      payment_intent: paymentIntentId,
      limit: 10, // Fetch recent refunds
    });
    const existingRefund = refunds.data.find(
      (r) =>
        r.status === "succeeded" &&
        r.amount === Math.round(order.depositAmount * 100)
    );

    if (existingRefund) {
      console.log(
        "Refund already exists for order:",
        orderId,
        "Refund ID:",
        existingRefund.id
      );
      order.depositRefunded = true;
      order.statusUpdatedAt = new Date();
      await order.save();
      console.log(
        "Order updated with depositRefunded: true for order:",
        orderId
      );

      // Optional: Notify buyer via email
      try {
        const transporter = require("nodemailer").createTransport({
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
          subject: `Refund Processed - Order #${order._id}`,
          text: `Dear ${order.buyerName},\n\nYour deposit of AED ${order.depositAmount} for Order #${order._id} has been refunded successfully.\n\nThank you!\nKuku Team`,
        };

        await transporter.sendMail(mailOptions);
        console.log("Refund notification email sent to:", order.buyer.email);
      } catch (emailError) {
        console.error(
          "Email notification failed for order:",
          orderId,
          "Error:",
          emailError.message
        );
      }

      return res.status(200).json({
        success: true,
        message: "Deposit already refunded, database updated",
        refund: existingRefund,
      });
    }

    // Create new refund
    const refundAmount = Math.round(order.depositAmount * 100); // Convert to cents (AED)
    console.log(
      "Creating refund for amount:",
      refundAmount,
      "Payment Intent:",
      paymentIntentId
    );

    const refund = await stripeInstance.refunds.create({
      payment_intent: paymentIntentId,
      amount: refundAmount,
      reason: "requested_by_customer",
    });

    console.log("Refund response:", refund);

    if (refund.status === "succeeded") {
      order.depositRefunded = true;
      order.statusUpdatedAt = new Date();
      await order.save();
      console.log(
        "Order updated with depositRefunded: true for order:",
        orderId
      );

      // Optional: Notify buyer via email
      try {
        const transporter = require("nodemailer").createTransport({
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
          subject: `Refund Processed - Order #${order._id}`,
          text: `Dear ${order.buyerName},\n\nYour deposit of AED ${order.depositAmount} for Order #${order._id} has been refunded successfully.\n\nThank you!\nKuku Team`,
        };

        await transporter.sendMail(mailOptions);
        console.log("Refund notification email sent to:", order.buyer.email);
      } catch (emailError) {
        console.error(
          "Email notification failed for order:",
          orderId,
          "Error:",
          emailError.message
        );
      }

      return res.status(200).json({
        success: true,
        message: "Deposit refunded successfully",
        refund,
      });
    } else {
      console.log(
        "Refund failed for order:",
        orderId,
        "Status:",
        refund.status
      );
      return res
        .status(500)
        .json({ success: false, message: "Refund processing failed", refund });
    }
  } catch (error) {
    console.error(
      "Refund error for order:",
      orderId || "unknown",
      "Error:",
      error.message
    );
    return res.status(500).json({
      success: false,
      message: "Server error during refund",
      error: error.message,
    });
  }
};

exports.FullRefundCancelledOrder = async (req, res) => {
  const orderId = req.params.id;
  try {
    console.log("Processing full refund for cancelled order:", orderId);

    // Fetch the order and populate buyer details
    const order = await Order.findById(orderId).populate("buyer", "email name");
    if (!order) {
      console.log("Order not found:", orderId);
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    // Check if the order is cancelled
    if (order.orderStatus !== "Cancelled") {
      console.log("Order not in Cancelled status:", order.orderStatus);
      return res.status(400).json({
        success: false,
        message: "Order must be in Cancelled status to process full refund",
      });
    }

    // Check if the order is a rental order
    if (order.products.some((p) => p.isRental)) {
      console.log("Order is a rental order:", orderId);
      return res.status(400).json({
        success: false,
        message: "Use RentedRefundDeposit for rental orders",
      });
    }

    // Check if the order has already been refunded
    if (order.isFullRefunded) {
      console.log("Full amount already refunded for order:", orderId);
      return res
        .status(400)
        .json({ success: false, message: "Full amount already refunded" });
    }

    // Verify payment intent ID exists
    const paymentIntentId = order.PaymentID;
    if (!paymentIntentId) {
      console.log("No payment ID found for order:", orderId);
      return res.status(400).json({
        success: false,
        message: "No payment ID found for this order",
      });
    }

    // Check for existing refunds
    const refunds = await stripeInstance.refunds.list({
      payment_intent: paymentIntentId,
      limit: 10,
    });
    const existingRefund = refunds.data.find(
      (r) =>
        r.status === "succeeded" &&
        r.amount === Math.round(order.finalAmount * 100)
    );

    if (existingRefund) {
      console.log(
        "Refund already exists for order:",
        orderId,
        "Refund ID:",
        existingRefund.id
      );
      order.fullRefundedAmount = order.finalAmount;
      order.isFullRefunded = true;
      order.statusUpdatedAt = new Date();
      await order.save();
      console.log(
        "Order updated with fullRefundedAmount:",
        order.finalAmount,
        "isFullRefunded: true for order:",
        orderId
      );

      // Notify buyer via email
      try {
        const transporter = require("nodemailer").createTransport({
          host: process.env.EMAIL_HOST,
          port: process.env.EMAIL_PORT,
          secure: true,
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: order.buyer.email,
          subject: `Full Refund Processed - Order #${order._id}`,
          text: `Dear ${order.buyerName},\n\nYour payment of AED ${order.finalAmount} for Order #${order._id} has been fully refunded due to cancellation.\n\nThank you!\nKuku Team`,
        };

        await transporter.sendMail(mailOptions);
        console.log("Refund notification email sent to:", order.buyer.email);
      } catch (emailError) {
        console.error(
          "Email notification failed for order:",
          orderId,
          "Error:",
          emailError.message
        );
      }

      return res.status(200).json({
        success: true,
        message: "Full amount already refunded, database updated",
        refund: existingRefund,
      });
    }

    // Create new refund for the full amount
    const refundAmount = Math.round(order.finalAmount * 100);
    console.log(
      "Creating full refund for amount:",
      refundAmount,
      "Payment Intent:",
      paymentIntentId
    );

    const refund = await stripeInstance.refunds.create({
      payment_intent: paymentIntentId,
      amount: refundAmount,
      reason: "requested_by_customer",
    });

    console.log("Refund response:", refund);

    if (refund.status === "succeeded") {
      order.fullRefundedAmount = order.finalAmount;
      order.isFullRefunded = true;
      order.statusUpdatedAt = new Date();
      await order.save();
      console.log(
        "Order updated with fullRefundedAmount:",
        order.finalAmount,
        "isFullRefunded: true for order:",
        orderId
      );

      // Notify buyer via email
      try {
        const transporter = require("nodemailer").createTransport({
          host: process.env.EMAIL_HOST,
          port: process.env.EMAIL_PORT,
          secure: true,
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: order.buyer.email,
          subject: `Full Refund Processed - Order #${order._id}`,
          text: `Dear ${order.buyerName},\n\nYour payment of AED ${order.finalAmount} for Order #${order._id} has been fully refunded due to cancellation.\n\nThank you!\nKuku Team`,
        };

        await transporter.sendMail(mailOptions);
        console.log("Refund notification email sent to:", order.buyer.email);
      } catch (emailError) {
        console.error(
          "Email notification failed for order:",
          orderId,
          "Error:",
          emailError.message
        );
      }

      return res.status(200).json({
        success: true,
        message: "Full amount refunded successfully",
        refund,
      });
    } else {
      console.log(
        "Refund failed for order:",
        orderId,
        "Status:",
        refund.status
      );
      return res
        .status(500)
        .json({ success: false, message: "Refund processing failed", refund });
    }
  } catch (error) {
    console.error(
      "Refund error for order:",
      orderId || "unknown",
      "Error:",
      error.message
    );
    return res.status(500).json({
      success: false,
      message: "Server error during refund",
      error: error.message,
    });
  }
};

exports.createOfferOrder = async (req, res) => {
  try {
    const {
      products,
      totalAmount,
      discount,
      couponCode,
      buyer,
      buyerName,
      finalAmount,
      shippingAddress,
      paymentMethod,
    } = req.body;

    if (!products || products.length === 0 || !buyer || !shippingAddress) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const offerIds = products.map((p) => p.offerId).filter(Boolean);
    if (offerIds.length !== products.length) {
      return res
        .status(400)
        .json({ message: "All products must have an offerId" });
    }

    const offers = await Offer.find({ _id: { $in: offerIds } }).populate(
      "product"
    );
    if (offers.length !== offerIds.length) {
      return res.status(404).json({ message: "One or more offers not found" });
    }

    for (const offer of offers) {
      // Allow retry if checkoutStatus is PendingCheckout, but check for existing order
      if (
        offer.status !== "Accepted" &&
        offer.checkoutStatus !== "NotCheckedOut" &&
        offer.checkoutStatus !== "PendingCheckout"
      ) {
        return res
          .status(400)
          .json({ message: `Offer ${offer._id} is not valid for checkout` });
      }
      if (offer.buyer._id.toString() !== buyer) {
        return res.status(403).json({
          message: `Offer ${offer._id} does not belong to this buyer`,
        });
      }
      // Check if offer is already in a paid order
      const existingOrder = await Order.findOne({
        "products.offerId": offer._id,
        isPaid: true,
      });
      if (existingOrder) {
        return res.status(400).json({
          message: `Offer ${offer._id} is already used in a paid order`,
        });
      }
    }

    const orderProducts = products.map((product) => {
      const offer = offers.find((o) => o._id.toString() === product.offerId);
      const productData = offer.product;
      return {
        product: productData._id,
        productName: productData.name,
        quantity: product.quantity || 1,
        price: offer.offerPrice,
        size: productData.size || null,
        isRental: false,
        // rentalOveragePrice: 0,
        offerId: product.offerId,
      };
    });

    const co2Data = {
      co2Saved: 5.33,
      co2Emitted: 6.5,
      category: products[0].category?.categoryName || "Unknown",
    };

    const order = new Order({
      buyer,
      buyerName,
      products: orderProducts,
      totalAmount,
      discount: discount || 0,
      finalAmount: finalAmount || totalAmount - (discount || 0),
      shippingAddress,
      paymentMethod: paymentMethod || "Credit Card",
      orderStatus: "Pending",
      isPaid: false,
      taxDetails: { gst: 0, vat: 0, otherTaxes: 0 },
      co2Saved: co2Data.co2Saved,
      co2Emitted: co2Data.co2Emitted,
      depositAmount: 0,
      depositRefunded: false,
      pickupProof: [],
      dropOffProof: [],
      qualityCheckProof: [],
      processingDetails: {
        pickupDetails: { agentName: "", pickupStatus: "", assignedTeam: "" },
        deliveryDetails: {
          provider: "",
          trackingNumber: "",
          estimatedDelivery: "",
          specialInstructions: "",
        },
        qualityChecklist: {
          qualityAssessment: {
            itemCondition: false,
            Packaging: false,
            labeling: false,
            documentation: false,
            qualityStandard: false,
            safetyChecking: false,
          },
          qualityDecision: {
            listing: "",
            kukit: "",
            giveAway: "",
            renting: "",
          },
          uploadphotos: "",
        },
        customerCare: { confirmationStatus: "", location: "" },
      },
    });

    await order.save();

    // Validate and handle shippingAddress
    let shippingAddressId = req.body.shippingAddress;
    if (!mongoose.Types.ObjectId.isValid(shippingAddressId)) {
      // If new address is provided, create it
      const newAddress = new Address({
        ...req.body.shippingAddress,
        user: buyer,
      });
      const savedAddress = await newAddress.save();
      shippingAddressId = savedAddress._id;
    }

    // Update user with order ID and shippingAddress ID
    await User.findByIdAndUpdate(
      buyer,
      {
        $push: { orders: order._id },
        $addToSet: { shippingAddress: shippingAddressId },
      },
      { new: true }
    );

    // Update order with the validated shippingAddressId
    order.shippingAddress = shippingAddressId;
    await order.save();

    // Only update checkoutStatus to PendingCheckout if not already set
    await Offer.updateMany(
      { _id: { $in: offerIds }, checkoutStatus: "NotCheckedOut" },
      { $set: { checkoutStatus: "PendingCheckout" } }
    );

    const cart = await Cart.findOne({ user: buyer });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    return res.status(201).json({
      message: "Offer order created successfully",
      order,
      co2Data,
      updatedCart: cart,
    });
  } catch (error) {
    console.error("Error creating offer order:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};


exports.updateOrder = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { processingDetails, orderStatus, orderStatusHistory } = req.body;

    const updateData = {};

    // Fetch the current order
    const currentOrder = await Order.findById(orderId);
    if (!currentOrder) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    console.log("Current orderStatus:", currentOrder.orderStatus);
    console.log("New orderStatus:", orderStatus);
    console.log("Frontend-provided orderStatusHistory:", orderStatusHistory);
    console.log("Processing Details:", processingDetails);

    let oldStatus = currentOrder.orderStatus;

    if (orderStatus) {
      updateData.orderStatus = orderStatus;
      updateData.statusUpdatedAt = new Date();
    }

    // Handle orderStatusHistory with deduplication
    if (orderStatusHistory && Array.isArray(orderStatusHistory)) {
      console.log("Using frontend-provided orderStatusHistory");
      const validHistory = orderStatusHistory.filter(
        (entry) =>
          entry.status &&
          entry.timestamp &&
          Order.schema
            .path("orderStatusHistory.0.status")
            .enumValues.includes(entry.status)
      );
      if (validHistory.length > 0) {
        updateData.orderStatusHistory = validHistory;
      } else {
        console.log(
          "No valid history provided, using existing orderStatusHistory"
        );
        updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
        if (orderStatus && orderStatus !== currentOrder.orderStatus) {
          const lastStatus =
            currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
          if (lastStatus !== orderStatus) {
            updateData.orderStatusHistory = [
              ...(currentOrder.orderStatusHistory || []),
              { status: orderStatus, timestamp: new Date() },
            ];
          }
        }
      }
    } else if (orderStatus && orderStatus !== currentOrder.orderStatus) {
      console.log("Calculating orderStatusHistory in backend");
      const lastStatus = currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
      if (lastStatus !== orderStatus) {
        updateData.orderStatusHistory = [
          ...(currentOrder.orderStatusHistory || []),
          { status: orderStatus, timestamp: new Date() },
        ];
      } else {
        updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
      }
    } else {
      console.log("No status change, keeping existing orderStatusHistory");
      updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
    }

    // Initialize ShipmentLink for AWB tracking
    const ShipmentLink = require("../models/shipmentLink");
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    if (processingDetails) {
      let warehouseId = processingDetails.warehouseId;
      if (!warehouseId) {
        const defaultWarehouse = await Warehouse.findOne({ isDefault: true });
        if (!defaultWarehouse) {
          return res.status(400).json({
            success: false,
            message:
              "No default warehouse configured. Please select a warehouse.",
          });
        }
        warehouseId = defaultWarehouse._id;
      }

      const warehouse = await Warehouse.findById(warehouseId);
      if (!warehouse) {
        return res.status(400).json({
          success: false,
          message: `Warehouse with ID ${warehouseId} not found or deleted. Please select a valid warehouse.`,
        });
      }

      const updatedProcessingDetails = {
        pickupDetails: {
          agentName:
            processingDetails.pickupDetails?.agentName ||
            currentOrder.processingDetails?.pickupDetails?.agentName ||
            "",
          pickupStatus:
            processingDetails.pickupDetails?.pickupStatus ||
            currentOrder.processingDetails?.pickupDetails?.pickupStatus ||
            "",
          awbNumber:
            processingDetails.pickupDetails?.awbNumber ||
            currentOrder.processingDetails?.pickupDetails?.awbNumber ||
            "",
          assignedTeam:
            processingDetails.pickupDetails?.assignedTeam ||
            currentOrder.processingDetails?.pickupDetails?.assignedTeam ||
            "",
          pickupStatusHistory:
            processingDetails.pickupDetails?.pickupStatusHistory ||
            currentOrder.processingDetails?.pickupDetails
              ?.pickupStatusHistory ||
            [],
        },
        deliveryDetails: {
          provider:
            processingDetails.deliveryDetails?.provider ||
            currentOrder.processingDetails?.deliveryDetails?.provider ||
            "",
          trackingNumber:
            processingDetails.deliveryDetails?.trackingNumber ||
            currentOrder.processingDetails?.deliveryDetails?.trackingNumber ||
            "",
          deliveryStatus:
            processingDetails.deliveryDetails?.deliveryStatus ||
            currentOrder.processingDetails?.deliveryDetails?.deliveryStatus ||
            "",
          estimatedDelivery:
            processingDetails.deliveryDetails?.estimatedDelivery ||
            currentOrder.processingDetails?.deliveryDetails
              ?.estimatedDelivery ||
            "",
          specialInstructions:
            processingDetails.deliveryDetails?.specialInstructions ||
            currentOrder.processingDetails?.deliveryDetails
              ?.specialInstructions ||
            "",
          deliveryStatusHistory:
            processingDetails.deliveryDetails?.deliveryStatusHistory ||
            currentOrder.processingDetails?.deliveryDetails
              ?.deliveryStatusHistory ||
            [],
        },
        returnDetails: {
          trackingNumber:
            processingDetails.returnDetails?.trackingNumber ||
            currentOrder.processingDetails?.returnDetails?.trackingNumber ||
            "",
          returnStatus:
            processingDetails.returnDetails?.returnStatus ||
            currentOrder.processingDetails?.returnDetails?.returnStatus ||
            "",
          returnStatusHistory:
            processingDetails.returnDetails?.returnStatusHistory ||
            currentOrder.processingDetails?.returnDetails
              ?.returnStatusHistory ||
            [],
        },
        qcRejectedItemDetail: {
          trackingNumber:
            processingDetails.qcRejectedItemDetail?.trackingNumber ||
            currentOrder.processingDetails?.qcRejectedItemDetail
              ?.trackingNumber ||
            "",
          rejectedStatus:
            processingDetails.qcRejectedItemDetail?.rejectedStatus ||
            currentOrder.processingDetails?.qcRejectedItemDetail
              ?.rejectedStatus ||
            "",
          qcRejectedItemDetailHistory:
            processingDetails.qcRejectedItemDetail
              ?.qcRejectedItemDetailHistory ||
            currentOrder.processingDetails?.qcRejectedItemDetail
              ?.qcRejectedItemDetailHistory ||
            [],
        },
        qualityChecklist: {
          qualityAssessment: {
            itemCondition:
              processingDetails.qualityChecklist?.qualityAssessment
                ?.itemCondition ||
              currentOrder.processingDetails?.qualityChecklist
                ?.qualityAssessment?.itemCondition ||
              false,
            Packaging:
              processingDetails.qualityChecklist?.qualityAssessment
                ?.Packaging ||
              currentOrder.processingDetails?.qualityChecklist
                ?.qualityAssessment?.Packaging ||
              false,
            labeling:
              processingDetails.qualityChecklist?.qualityAssessment?.labeling ||
              currentOrder.processingDetails?.qualityChecklist
                ?.qualityAssessment?.labeling ||
              false,
            documentation:
              processingDetails.qualityChecklist?.qualityAssessment
                ?.documentation ||
              currentOrder.processingDetails?.qualityChecklist
                ?.qualityAssessment?.documentation ||
              false,
            qualityStandard:
              processingDetails.qualityChecklist?.qualityAssessment
                ?.qualityStandard ||
              currentOrder.processingDetails?.qualityChecklist
                ?.qualityAssessment?.qualityStandard ||
              false,
            safetyChecking:
              processingDetails.qualityChecklist?.qualityAssessment
                ?.safetyChecking ||
              currentOrder.processingDetails?.qualityChecklist
                ?.qualityAssessment?.safetyChecking ||
              false,
          },
          qualityResult:
            processingDetails.qualityChecklist?.qualityResult ||
            currentOrder.processingDetails?.qualityChecklist?.qualityResult ||
            "Pending",
          rejectionReason:
            processingDetails.qualityChecklist?.rejectionReason ||
            currentOrder.processingDetails?.qualityChecklist?.rejectionReason ||
            "",
          listingCategory: {
            listing:
              processingDetails.qualityChecklist?.listingCategory?.listing ||
              currentOrder.processingDetails?.qualityChecklist?.listingCategory
                ?.listing ||
              "",
            kukit:
              processingDetails.qualityChecklist?.listingCategory?.kukit ||
              currentOrder.processingDetails?.qualityChecklist?.listingCategory
                ?.kukit ||
              "",
            giveAway:
              processingDetails.qualityChecklist?.listingCategory?.giveAway ||
              currentOrder.processingDetails?.qualityChecklist?.listingCategory
                ?.giveAway ||
              "",
            renting:
              processingDetails.qualityChecklist?.listingCategory?.renting ||
              currentOrder.processingDetails?.qualityChecklist?.listingCategory
                ?.renting ||
              "",
          },
          uploadphotos:
            processingDetails.qualityChecklist?.uploadphotos ||
            currentOrder.processingDetails?.qualityChecklist?.uploadphotos ||
            "",
        },
        customerCare: {
          confirmationStatus:
            processingDetails.customerCare?.confirmationStatus ||
            currentOrder.processingDetails?.customerCare?.confirmationStatus ||
            "",
          date:
            processingDetails.customerCare?.date ||
            currentOrder.processingDetails?.customerCare?.date ||
            null,
          time:
            processingDetails.customerCare?.time ||
            currentOrder.processingDetails?.customerCare?.time ||
            "",
          location:
            processingDetails.customerCare?.location ||
            currentOrder.processingDetails?.customerCare?.location ||
            "",
        },
        warehouseId: warehouseId,
      };

      // Update Pickup Status History for Leg-1
      if (
        processingDetails.pickupDetails?.pickupStatus &&
        processingDetails.pickupDetails.pickupStatus !==
          currentOrder.processingDetails?.pickupDetails?.pickupStatus
      ) {
        updatedProcessingDetails.pickupDetails.pickupStatusHistory = [
          ...(currentOrder.processingDetails?.pickupDetails
            ?.pickupStatusHistory || []),
          {
            status: processingDetails.pickupDetails.pickupStatus,
            timestamp: new Date(),
          },
        ];
      }

      // Update Delivery Status History for Leg-2
      if (
        processingDetails.deliveryDetails?.deliveryStatus &&
        processingDetails.deliveryDetails.deliveryStatus !==
          currentOrder.processingDetails?.deliveryDetails?.deliveryStatus
      ) {
        updatedProcessingDetails.deliveryDetails.deliveryStatusHistory = [
          ...(currentOrder.processingDetails?.deliveryDetails
            ?.deliveryStatusHistory || []),
          {
            status: processingDetails.deliveryDetails.deliveryStatus,
            timestamp: new Date(),
          },
        ];
      }

      // Update Return Status History for RTO
      if (
        processingDetails.returnDetails?.returnStatus &&
        processingDetails.returnDetails.returnStatus !==
          currentOrder.processingDetails?.returnDetails?.returnStatus
      ) {
        updatedProcessingDetails.returnDetails.returnStatusHistory = [
          ...(currentOrder.processingDetails?.returnDetails
            ?.returnStatusHistory || []),
          {
            status: processingDetails.returnDetails.returnStatus,
            timestamp: new Date(),
          },
        ];
      }

      // Update QC Rejected Status History
      if (
        processingDetails.qcRejectedItemDetail?.rejectedStatus &&
        processingDetails.qcRejectedItemDetail.rejectedStatus !==
          currentOrder.processingDetails?.qcRejectedItemDetail?.rejectedStatus
      ) {
        updatedProcessingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory =
          [
            ...(currentOrder.processingDetails?.qcRejectedItemDetail
              ?.qcRejectedItemDetailHistory || []),
            {
              status: processingDetails.qcRejectedItemDetail.rejectedStatus,
              timestamp: new Date(),
            },
          ];
      }

      // Handle AWBs in ShipmentLink
      // Pickup AWB
      if (
        processingDetails.pickupDetails?.awbNumber &&
        processingDetails.pickupDetails.awbNumber !==
          currentOrder.processingDetails?.pickupDetails?.awbNumber
      ) {
        shipmentLink.awbs.push({
          type: "pickup",
          awbNumber: processingDetails.pickupDetails.awbNumber,
          createdAt: new Date(),
        });
      }

      // Delivery AWB
      if (
        processingDetails.deliveryDetails?.trackingNumber &&
        processingDetails.deliveryDetails.trackingNumber !==
          currentOrder.processingDetails?.deliveryDetails?.trackingNumber
      ) {
        shipmentLink.awbs.push({
          type: "delivery",
          awbNumber: processingDetails.deliveryDetails.trackingNumber,
          createdAt: new Date(),
        });
      }

      // Return AWB
      if (
        processingDetails.returnDetails?.trackingNumber &&
        processingDetails.returnDetails.trackingNumber !==
          currentOrder.processingDetails?.returnDetails?.trackingNumber
      ) {
        shipmentLink.awbs.push({
          type: "rentedReturn",
          awbNumber: processingDetails.returnDetails.trackingNumber,
          createdAt: new Date(),
        });
      }

      // Forward shipment on quality fail
      if (
        processingDetails.qualityChecklist?.qualityResult === "Fail" &&
        !processingDetails.qcRejectedItemDetail?.trackingNumber
      ) {
        const order = await Order.findById(orderId)
          .populate("products.product")
          .populate("buyer");
        if (!order) {
          return res
            .status(404)
            .json({ success: false, message: "Order not found" });
        }

        const sellerEmail =
          order.products[0]?.product?.seller?.email ||
          process.env.DEFAULT_SELLER_EMAIL;
        const itemName = order.products[0].product.name;
        const reason =
          processingDetails.qualityChecklist?.rejectionReason || "Quality fail";
        const damageImage =
          processingDetails.qualityChecklist?.uploadphotos ||
          "https://example.com/default-damage.jpg";

        await notifyQualityFail(sellerEmail, itemName, reason, damageImage);

        const sellerAddress = {
          name: order.products[0]?.product?.seller?.name || "Seller",
          mob_no_country_code:
            order.products[0]?.product?.pickupAddress?.mob_no_country_code ||
            "971",
          mobile_number:
            order.products[0]?.product?.seller?.phone || "0000000000",
          house_no: order.products[0]?.product?.pickupAddress?.house_no || "",
          building_name:
            order.products[0]?.product?.pickupAddress?.building_name ||
            "Default Building",
          area:
            order.products[0]?.product?.pickupAddress?.area || "Default Area",
          landmark:
            order.products[0]?.product?.pickupAddress?.landmark ||
            "Default Landmark",
          city: order.products[0]?.product?.pickupAddress?.city || "Dubai",
          address_type:
            order.products[0]?.product?.pickupAddress?.address_type || "Normal",
        };

        const warehouseAddress = {
          name: warehouse.name,
          mob_no_country_code: warehouse.mob_no_country_code || "971",
          mobile_number: warehouse.mobile_number,
          house_no: warehouse.house_no,
          building_name: warehouse.building_name,
          area: warehouse.area,
          landmark: warehouse.landmark,
          city: warehouse.city,
          address_type: warehouse.address_type || "Normal",
        };

        const forwardPayload = {
          delivery_type: "Next Day",
          load_type: "Non-document",
          consignment_type: "FORWARD",
          description: `Return for rejected Order #${orderId} due to ${reason}`,
          weight:
            order.products.reduce((sum, p) => sum + (p.weight || 1), 0) || 2,
          payment_type: "PREPAID",
          cod_amount: 0,
          num_pieces: order.products.length || 1,
          customer_reference_number: orderId,
          origin_address_name: warehouseAddress.name,
          origin_address_mob_no_country_code:
            warehouseAddress.mob_no_country_code,
          origin_address_mobile_number: warehouseAddress.mobile_number,
          origin_address_house_no: warehouseAddress.house_no,
          origin_address_building_name: warehouseAddress.building_name,
          origin_address_area: warehouseAddress.area,
          origin_address_landmark: warehouseAddress.landmark,
          origin_address_city: warehouseAddress.city,
          origin_address_type: warehouseAddress.address_type,
          destination_address_name: sellerAddress.name,
          destination_address_mob_no_country_code:
            sellerAddress.mob_no_country_code,
          destination_address_mobile_number: sellerAddress.mobile_number,
          destination_address_house_no: sellerAddress.house_no,
          destination_address_building_name: sellerAddress.building_name,
          destination_address_area: sellerAddress.area,
          destination_address_landmark: sellerAddress.landmark,
          destination_address_city: sellerAddress.city,
          destination_address_type: sellerAddress.address_type,
          pickup_date: new Date().toISOString().split("T")[0],
          rejectionReason: reason,
          uploadphotos: damageImage,
        };

        const { createShipment } = require("./shipmentController");
        const response = await createShipment({ body: forwardPayload }, res);
        updatedProcessingDetails.qcRejectedItemDetail.trackingNumber =
          response.awbNo;
        updatedProcessingDetails.qcRejectedItemDetail.rejectedStatus =
          "Pickup Scheduled";
        updatedProcessingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory =
          [
            ...(currentOrder.processingDetails?.qcRejectedItemDetail
              ?.qcRejectedItemDetailHistory || []),
            { status: "Pickup Scheduled", timestamp: new Date() },
          ];

        // Add QC Reject AWB to ShipmentLink
        shipmentLink.awbs.push({
          type: "qcReject",
          awbNumber: response.awbNo,
          createdAt: new Date(),
        });

        updateData.orderStatus = "QC-Rejected Pickup Scheduled";
        const lastStatus =
          currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
        if (lastStatus !== "QC-Rejected Pickup Scheduled") {
          updateData.orderStatusHistory = [
            ...(currentOrder.orderStatusHistory || []),
            { status: "QC-Rejected Pickup Scheduled", timestamp: new Date() },
          ];
        }

        await notifyReverseShipment(sellerEmail, orderId, response.awbNo);
      }

      // Forward shipment on quality pass
      if (
        processingDetails.qualityChecklist?.qualityResult === "Pass" &&
        !processingDetails.deliveryDetails?.trackingNumber
      ) {
        const order = await Order.findById(orderId)
          .populate("products.product")
          .populate("buyer");
        if (!order) {
          return res
            .status(404)
            .json({ success: false, message: "Order not found" });
        }

        const buyerAddress = {
          name: order.buyer?.name || "Buyer",
          mob_no_country_code: order.buyer?.phone?.countryCode || "971",
          mobile_number: order.buyer?.phone?.number || "0000000000",
          house_no: order.buyer?.address?.house_no || "",
          building_name:
            order.buyer?.address?.building_name || "Default Building",
          area: order.buyer?.address?.area || "Default Area",
          landmark: order.buyer?.address?.landmark || "Default Landmark",
          city: order.buyer?.address?.city || "Dubai",
          address_type: order.buyer?.address?.address_type || "Normal",
        };

        const warehouseAddress = {
          name: warehouse.name,
          mob_no_country_code: warehouse.mob_no_country_code || "971",
          mobile_number: warehouse.mobile_number,
          house_no: warehouse.house_no,
          building_name: warehouse.building_name,
          area: warehouse.area,
          landmark: warehouse.landmark,
          city: warehouse.city,
          address_type: warehouse.address_type || "Normal",
        };

        const forwardPayload = {
          delivery_type: "Next Day",
          load_type: "Non-document",
          consignment_type: "FORWARD",
          description: `Delivery for Order #${orderId}`,
          weight:
            order.products.reduce((sum, p) => sum + (p.weight || 1), 0) || 2,
          payment_type: "PREPAID",
          cod_amount: 0,
          num_pieces: order.products.length || 1,
          customer_reference_number: orderId,
          origin_address_name: warehouseAddress.name,
          origin_address_mob_no_country_code:
            warehouseAddress.mob_no_country_code,
          origin_address_mobile_number: warehouseAddress.mobile_number,
          origin_address_house_no: warehouseAddress.house_no,
          origin_address_building_name: warehouseAddress.building_name,
          origin_address_area: warehouseAddress.area,
          origin_address_landmark: warehouseAddress.landmark,
          origin_address_city: warehouseAddress.city,
          origin_address_type: warehouseAddress.address_type,
          destination_address_name: buyerAddress.name,
          destination_address_mob_no_country_code:
            buyerAddress.mob_no_country_code,
          destination_address_mobile_number: buyerAddress.mobile_number,
          destination_address_house_no: buyerAddress.house_no,
          destination_address_building_name: buyerAddress.building_name,
          destination_address_area: buyerAddress.area,
          destination_address_landmark: buyerAddress.landmark,
          destination_address_city: buyerAddress.city,
          destination_address_type: buyerAddress.address_type,
          pickup_date: new Date().toISOString().split("T")[0],
        };

        const { createShipment } = require("./shipmentController");
        const response = await createShipment({ body: forwardPayload }, res);
        updatedProcessingDetails.deliveryDetails.trackingNumber =
          response.awbNo;
        updatedProcessingDetails.deliveryDetails.deliveryStatus = "Scheduled";

        // Add Delivery AWB to ShipmentLink
        shipmentLink.awbs.push({
          type: "delivery",
          awbNumber: response.awbNo,
          createdAt: new Date(),
        });

        updateData.orderStatus = "Out for delivery";
        const lastStatus =
          currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
        if (lastStatus !== "Out for delivery") {
          updateData.orderStatusHistory = [
            ...(currentOrder.orderStatusHistory || []),
            { status: "Out for delivery", timestamp: new Date() },
          ];
        }

        const buyerEmail = order.buyer?.email || "defaultbuyer@example.com";
        await notifyDeliveryScheduled(buyerEmail, orderId, response.awbNo);
      }

      // Save ShipmentLink if any AWBs were added
      if (shipmentLink.isModified("awbs")) {
        await shipmentLink.save();
        console.log("ShipmentLink updated:", shipmentLink);
      }

      updateData.processingDetails = updatedProcessingDetails;
    }

    updateData.orderStatusHistory =
      updateData.orderStatusHistory || currentOrder.orderStatusHistory || [];

    const order = await Order.findByIdAndUpdate(
      orderId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    console.log(
      "Final updateData.orderStatusHistory:",
      updateData.orderStatusHistory
    );
    console.log("Updated orderStatusHistory:", order.orderStatusHistory);
    if (orderStatus && oldStatus !== orderStatus) {
      try {
        console.log(
          `🔔 Triggering notification for status change: ${oldStatus} -> ${orderStatus}`
        );
        await sendOrderStatusNotification({
          orderId: orderId,
          status: orderStatus,
        });
      } catch (notifError) {
        console.error("Notification send failed:", notifError);
      }
    }
    res
      .status(200)
      .json({ success: true, message: "Order updated successfully", order });
  } catch (error) {
    console.error("Error updating order:", error);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};



exports.updateReturnOrder = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { 
      returnProcessingDetails, // Only handle this
      orderStatus, 
      orderStatusHistory,
      rejectionReason 
    } = req.body;

    const updateData = {};

    // Fetch the current order
    const currentOrder = await Order.findById(orderId);
    if (!currentOrder) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    console.log("Current orderStatus:", currentOrder.orderStatus);
    console.log("New orderStatus:", orderStatus);
    console.log("Frontend-provided orderStatusHistory:", orderStatusHistory);
    console.log("Return Processing Details:", returnProcessingDetails);

    let oldStatus = currentOrder.orderStatus;

    if (orderStatus) {
      updateData.orderStatus = orderStatus;
      updateData.statusUpdatedAt = new Date();
    }

    // Handle orderStatusHistory with deduplication (same as updateOrder)
    if (orderStatusHistory && Array.isArray(orderStatusHistory)) {
      console.log("Using frontend-provided orderStatusHistory");
      const validHistory = orderStatusHistory.filter(
        (entry) =>
          entry.status &&
          entry.timestamp &&
          Order.schema
            .path("orderStatusHistory.0.status")
            .enumValues.includes(entry.status)
      );
      if (validHistory.length > 0) {
        updateData.orderStatusHistory = validHistory;
      } else {
        console.log(
          "No valid history provided, using existing orderStatusHistory"
        );
        updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
        if (orderStatus && orderStatus !== currentOrder.orderStatus) {
          const lastStatus =
            currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
          if (lastStatus !== orderStatus) {
            updateData.orderStatusHistory = [
              ...(currentOrder.orderStatusHistory || []),
              { status: orderStatus, timestamp: new Date() },
            ];
          }
        }
      }
    } else if (orderStatus && orderStatus !== currentOrder.orderStatus) {
      console.log("Calculating orderStatusHistory in backend");
      const lastStatus = currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
      if (lastStatus !== orderStatus) {
        updateData.orderStatusHistory = [
          ...(currentOrder.orderStatusHistory || []),
          { status: orderStatus, timestamp: new Date() },
        ];
      } else {
        updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
      }
    } else {
      console.log("No status change, keeping existing orderStatusHistory");
      updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
    }

    // Initialize ShipmentLink for AWB tracking
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    // Handle returnProcessingDetails (NEW LOGIC - FULL, NO SKIP)
    if (returnProcessingDetails) {
      let warehouseId = returnProcessingDetails.warehouseId;
      if (!warehouseId) {
        const defaultWarehouse = await Warehouse.findOne({ isDefault: true });
        if (!defaultWarehouse) {
          return res.status(400).json({
            success: false,
            message:
              "No default warehouse configured. Please select a warehouse.",
          });
        }
        warehouseId = defaultWarehouse._id;
      }

      const warehouse = await Warehouse.findById(warehouseId);
      if (!warehouse) {
        return res.status(400).json({
          success: false,
          message: `Warehouse with ID ${warehouseId} not found or deleted. Please select a valid warehouse.`,
        });
      }

      const updatedReturnProcessingDetails = {
        customerCare: {
          assignedTo: returnProcessingDetails.customerCare?.assignedTo || currentOrder.returnProcessingDetails?.customerCare?.assignedTo || null,
          assignedAt: returnProcessingDetails.customerCare?.assignedAt || currentOrder.returnProcessingDetails?.customerCare?.assignedAt || null,
          notes: returnProcessingDetails.customerCare?.notes || currentOrder.returnProcessingDetails?.customerCare?.notes || "",
          confirmationStatus: returnProcessingDetails.customerCare?.confirmationStatus || currentOrder.returnProcessingDetails?.customerCare?.confirmationStatus || "",
        },
        buyerPickup: {
          trackingNumber: returnProcessingDetails.buyerPickup?.trackingNumber || currentOrder.returnProcessingDetails?.buyerPickup?.trackingNumber || "",
          pickupStatus: returnProcessingDetails.buyerPickup?.pickupStatus || currentOrder.returnProcessingDetails?.buyerPickup?.pickupStatus || "",
          pickupStatusHistory: returnProcessingDetails.buyerPickup?.pickupStatusHistory || currentOrder.returnProcessingDetails?.buyerPickup?.pickupStatusHistory || [],
          assignedAt: returnProcessingDetails.buyerPickup?.assignedAt || currentOrder.returnProcessingDetails?.buyerPickup?.assignedAt || null,
          pickedUpAt: returnProcessingDetails.buyerPickup?.pickedUpAt || currentOrder.returnProcessingDetails?.buyerPickup?.pickedUpAt || null,
          proof: returnProcessingDetails.buyerPickup?.proof || currentOrder.returnProcessingDetails?.buyerPickup?.proof || [],
        },
        qualityCheck: {
          assignedTo: returnProcessingDetails.qualityCheck?.assignedTo || currentOrder.returnProcessingDetails?.qualityCheck?.assignedTo || null,
          assignedAt: returnProcessingDetails.qualityCheck?.assignedAt || currentOrder.returnProcessingDetails?.qualityCheck?.assignedAt || null,
          checkedAt: returnProcessingDetails.qualityCheck?.checkedAt || currentOrder.returnProcessingDetails?.qualityCheck?.checkedAt || null,
          qualityResult: returnProcessingDetails.qualityCheck?.qualityResult || currentOrder.returnProcessingDetails?.qualityCheck?.qualityResult || "",
          rejectionReason: returnProcessingDetails.qualityCheck?.rejectionReason || currentOrder.returnProcessingDetails?.qualityCheck?.rejectionReason || "",
          qualityCheckProof: returnProcessingDetails.qualityCheck?.qualityCheckProof || currentOrder.returnProcessingDetails?.qualityCheck?.qualityCheckProof || [],
        },
        sellerDelivery: {
          trackingNumber: returnProcessingDetails.sellerDelivery?.trackingNumber || currentOrder.returnProcessingDetails?.sellerDelivery?.trackingNumber || "",
          deliveryStatus: returnProcessingDetails.sellerDelivery?.deliveryStatus || currentOrder.returnProcessingDetails?.sellerDelivery?.deliveryStatus || "",
          deliveryStatusHistory: returnProcessingDetails.sellerDelivery?.deliveryStatusHistory || currentOrder.returnProcessingDetails?.sellerDelivery?.deliveryStatusHistory || [],
          assignedAt: returnProcessingDetails.sellerDelivery?.assignedAt || currentOrder.returnProcessingDetails?.sellerDelivery?.assignedAt || null,
          deliveredAt: returnProcessingDetails.sellerDelivery?.deliveredAt || currentOrder.returnProcessingDetails?.sellerDelivery?.deliveredAt || null,
          proof: returnProcessingDetails.sellerDelivery?.proof || currentOrder.returnProcessingDetails?.sellerDelivery?.proof || [],
        },
        buyerReturnInfo: {
          condition: returnProcessingDetails.buyerReturnInfo?.condition || currentOrder.returnProcessingDetails?.buyerReturnInfo?.condition || "",
          reasons: returnProcessingDetails.buyerReturnInfo?.reasons || currentOrder.returnProcessingDetails?.buyerReturnInfo?.reasons || [],
          returnInitiatedAt: returnProcessingDetails.buyerReturnInfo?.returnInitiatedAt || currentOrder.returnProcessingDetails?.buyerReturnInfo?.returnInitiatedAt || null,
          returnCompletedAt: returnProcessingDetails.buyerReturnInfo?.returnCompletedAt || currentOrder.returnProcessingDetails?.buyerReturnInfo?.returnCompletedAt || null,
        },
        warehouseId: warehouseId,
      };

      // Update buyerPickup Status History if changed
      if (
        returnProcessingDetails.buyerPickup?.pickupStatus &&
        returnProcessingDetails.buyerPickup.pickupStatus !==
          currentOrder.returnProcessingDetails?.buyerPickup?.pickupStatus
      ) {
        updatedReturnProcessingDetails.buyerPickup.pickupStatusHistory = [
          ...(currentOrder.returnProcessingDetails?.buyerPickup
            ?.pickupStatusHistory || []),
          {
            status: returnProcessingDetails.buyerPickup.pickupStatus,
            timestamp: new Date(),
            updatedBy: returnProcessingDetails.buyerPickup?.updatedBy || null,
            notes: returnProcessingDetails.buyerPickup?.notes || "",
          },
        ];
      }

      // Update sellerDelivery Status History if changed
      if (
        returnProcessingDetails.sellerDelivery?.deliveryStatus &&
        returnProcessingDetails.sellerDelivery.deliveryStatus !==
          currentOrder.returnProcessingDetails?.sellerDelivery?.deliveryStatus
      ) {
        updatedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory = [
          ...(currentOrder.returnProcessingDetails?.sellerDelivery
            ?.deliveryStatusHistory || []),
          {
            status: returnProcessingDetails.sellerDelivery.deliveryStatus,
            timestamp: new Date(),
            updatedBy: returnProcessingDetails.sellerDelivery?.updatedBy || null,
            notes: returnProcessingDetails.sellerDelivery?.notes || "",
          },
        ];
      }

      // Handle AWBs in ShipmentLink for return flow
      // Buyer Pickup AWB
      if (
        returnProcessingDetails.buyerPickup?.trackingNumber &&
        returnProcessingDetails.buyerPickup.trackingNumber !==
          currentOrder.returnProcessingDetails?.buyerPickup?.trackingNumber
      ) {
        shipmentLink.awbs.push({
          type: "returnBuyerPickup",
          awbNumber: returnProcessingDetails.buyerPickup.trackingNumber,
          createdAt: new Date(),
        });
      }

      // Seller Delivery AWB (QC Fail)
      if (
        returnProcessingDetails.sellerDelivery?.trackingNumber &&
        returnProcessingDetails.sellerDelivery.trackingNumber !==
          currentOrder.returnProcessingDetails?.sellerDelivery?.trackingNumber
      ) {
        shipmentLink.awbs.push({
          type: "returnSellerDelivery",
          awbNumber: returnProcessingDetails.sellerDelivery.trackingNumber,
          createdAt: new Date(),
        });
      }

      // NEW: For QC Fail in return flow - create forward shipment to seller (full logic, no skip)
      if (
        returnProcessingDetails.qualityCheck?.qualityResult === "Fail" &&
        !returnProcessingDetails.sellerDelivery?.trackingNumber
      ) {
        const order = await Order.findById(orderId)
          .populate("products.product")
          .populate("buyer");
        if (!order) {
          return res
            .status(404)
            .json({ success: false, message: "Order not found" });
        }

        const sellerEmail =
          order.products[0]?.product?.seller?.email ||
          process.env.DEFAULT_SELLER_EMAIL;
        const itemName = order.products[0].product.name;
        const reason =
          returnProcessingDetails.qualityCheck?.rejectionReason || "Quality fail";
        const damageImage =
          returnProcessingDetails.qualityCheck?.qualityCheckProof?.[0]?.images?.[0] ||
          "https://example.com/default-damage.jpg";

        await notifyQualityFail(sellerEmail, itemName, reason, damageImage);

        const sellerAddress = {
          name: order.products[0]?.product?.seller?.name || "Seller",
          mob_no_country_code:
            order.products[0]?.product?.pickupAddress?.mob_no_country_code ||
            "971",
          mobile_number:
            order.products[0]?.product?.seller?.phone || "501234567",
          house_no: order.products[0]?.product?.pickupAddress?.house_no || "",
          building_name:
            order.products[0]?.product?.pickupAddress?.building_name || "",
          area:
            order.products[0]?.product?.pickupAddress?.area || "",
          landmark:
            order.products[0]?.product?.pickupAddress?.landmark ||
            "",
          city: order.products[0]?.product?.pickupAddress?.city || "Dubai",
          address_type:
            order.products[0]?.product?.pickupAddress?.address_type || "Normal",
        };

        const warehouseAddress = {
          name: warehouse.name,
          mob_no_country_code: warehouse.mob_no_country_code || "971",
          mobile_number: warehouse.mobile_number,
          house_no: warehouse.house_no,
          building_name: warehouse.building_name,
          area: warehouse.area,
          landmark: warehouse.landmark,
          city: warehouse.city,
          address_type: warehouse.address_type || "Normal",
        };

        const forwardPayload = {
          delivery_type: "Next Day",
          load_type: "Non-document",
          consignment_type: "FORWARD",
          description: `Return for rejected Order #${orderId} due to ${reason}`,
          weight:
            order.products.reduce((sum, p) => sum + (p.weight || 1), 0) || 2,
          payment_type: "PREPAID",
          cod_amount: 0,
          num_pieces: order.products.length || 1,
          customer_reference_number: orderId,
          origin_address_name: warehouseAddress.name,
          origin_address_mob_no_country_code:
            warehouseAddress.mob_no_country_code,
          origin_address_mobile_number: warehouseAddress.mobile_number,
          origin_address_house_no: warehouseAddress.house_no,
          origin_address_building_name: warehouseAddress.building_name,
          origin_address_area: warehouseAddress.area,
          origin_address_landmark: warehouseAddress.landmark,
          origin_address_city: warehouseAddress.city,
          origin_address_type: warehouseAddress.address_type,
          destination_address_name: sellerAddress.name,
          destination_address_mob_no_country_code:
            sellerAddress.mob_no_country_code,
          destination_address_mobile_number: sellerAddress.mobile_number,
          destination_address_house_no: sellerAddress.house_no,
          destination_address_building_name: sellerAddress.building_name,
          destination_address_area: sellerAddress.area,
          destination_address_landmark: sellerAddress.landmark,
          destination_address_city: sellerAddress.city,
          destination_address_type: sellerAddress.address_type,
          pickup_date: new Date().toISOString().split("T")[0],
          rejectionReason: reason,
          uploadphotos: damageImage,
        };

        const { createShipment } = require("./shipmentController");
        const response = await createShipment({ body: forwardPayload }, res); // Use existing createShipment for forward
        updatedReturnProcessingDetails.sellerDelivery.trackingNumber =
          response.awbNo;
        updatedReturnProcessingDetails.sellerDelivery.deliveryStatus =
          "Pickup Scheduled";
        updatedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory =
          [
            ...(currentOrder.returnProcessingDetails?.sellerDelivery
              ?.deliveryStatusHistory || []),
            { status: "Pickup Scheduled", timestamp: new Date() },
          ];

        // Add QC Reject AWB to ShipmentLink
        shipmentLink.awbs.push({
          type: "returnQCReject",
          awbNumber: response.awbNo,
          createdAt: new Date(),
        });

        updateData.orderStatus = "Return QC-Rejected Scheduled"; // Adjust status as per your enum
        const lastStatus =
          currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
        if (lastStatus !== "Return QC-Rejected Scheduled") {
          updateData.orderStatusHistory = [
            ...(currentOrder.orderStatusHistory || []),
            { status: "Return QC-Rejected Scheduled", timestamp: new Date() },
          ];
        }

        await notifyReverseShipment(sellerEmail, orderId, response.awbNo);
      }

      // Save ShipmentLink if any AWBs were added
      if (shipmentLink.isModified("awbs")) {
        await shipmentLink.save();
        console.log("ShipmentLink updated for return:", shipmentLink);
      }

      updateData.returnProcessingDetails = updatedReturnProcessingDetails;
    }

    updateData.orderStatusHistory =
      updateData.orderStatusHistory || currentOrder.orderStatusHistory || [];

    const order = await Order.findByIdAndUpdate(
      orderId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    console.log(
      "Final updateData.orderStatusHistory:",
      updateData.orderStatusHistory
    );
    console.log("Updated orderStatusHistory:", order.orderStatusHistory);
    if (orderStatus && oldStatus !== orderStatus) {
      try {
        console.log(
          `🔔 Triggering notification for return status change: ${oldStatus} -> ${orderStatus}`
        );
        await sendOrderStatusNotification({
          orderId: orderId,
          status: orderStatus,
        });
      } catch (notifError) {
        console.error("Notification send failed:", notifError);
      }
    }
    res
      .status(200)
      .json({ success: true, message: "Return order updated successfully", order });
  } catch (error) {
    console.error("Error updating return order:", error);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};


exports.updateRentedReturnOrder = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { 
      RentedReturnProcessingDetails, // Only handle this
      orderStatus, 
      orderStatusHistory,
      rejectionReason 
    } = req.body;

    const updateData = {};

    // Fetch the current order
    const currentOrder = await Order.findById(orderId);
    if (!currentOrder) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    console.log("Current orderStatus:", currentOrder.orderStatus);
    console.log("New orderStatus:", orderStatus);
    console.log("Frontend-provided orderStatusHistory:", orderStatusHistory);
    console.log("Rented Return Processing Details:", RentedReturnProcessingDetails);

    let oldStatus = currentOrder.orderStatus;

    if (orderStatus) {
      updateData.orderStatus = orderStatus;
      updateData.statusUpdatedAt = new Date();
    }

    // Handle orderStatusHistory with deduplication (same as updateOrder)
    if (orderStatusHistory && Array.isArray(orderStatusHistory)) {
      console.log("Using frontend-provided orderStatusHistory");
      const validHistory = orderStatusHistory.filter(
        (entry) =>
          entry.status &&
          entry.timestamp &&
          Order.schema
            .path("orderStatusHistory.0.status")
            .enumValues.includes(entry.status)
      );
      if (validHistory.length > 0) {
        updateData.orderStatusHistory = validHistory;
      } else {
        console.log(
          "No valid history provided, using existing orderStatusHistory"
        );
        updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
        if (orderStatus && orderStatus !== currentOrder.orderStatus) {
          const lastStatus =
            currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
          if (lastStatus !== orderStatus) {
            updateData.orderStatusHistory = [
              ...(currentOrder.orderStatusHistory || []),
              { status: orderStatus, timestamp: new Date() },
            ];
          }
        }
      }
    } else if (orderStatus && orderStatus !== currentOrder.orderStatus) {
      console.log("Calculating orderStatusHistory in backend");
      const lastStatus = currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
      if (lastStatus !== orderStatus) {
        updateData.orderStatusHistory = [
          ...(currentOrder.orderStatusHistory || []),
          { status: orderStatus, timestamp: new Date() },
        ];
      } else {
        updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
      }
    } else {
      console.log("No status change, keeping existing orderStatusHistory");
      updateData.orderStatusHistory = currentOrder.orderStatusHistory || [];
    }

    // Initialize ShipmentLink for AWB tracking
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    // Handle RentedReturnProcessingDetails (NEW LOGIC - FULL, NO SKIP)
    if (RentedReturnProcessingDetails) {
      let warehouseId = RentedReturnProcessingDetails.warehouseId;
      if (!warehouseId) {
        const defaultWarehouse = await Warehouse.findOne({ isDefault: true });
        if (!defaultWarehouse) {
          return res.status(400).json({
            success: false,
            message:
              "No default warehouse configured. Please select a warehouse.",
          });
        }
        warehouseId = defaultWarehouse._id;
      }

      const warehouse = await Warehouse.findById(warehouseId);
      if (!warehouse) {
        return res.status(400).json({
          success: false,
          message: `Warehouse with ID ${warehouseId} not found or deleted. Please select a valid warehouse.`,
        });
      }

      const updatedRentedReturnProcessingDetails = {
        customerCare: {
          assignedTo: RentedReturnProcessingDetails.customerCare?.assignedTo || currentOrder.RentedReturnProcessingDetails?.customerCare?.assignedTo || null,
          assignedAt: RentedReturnProcessingDetails.customerCare?.assignedAt || currentOrder.RentedReturnProcessingDetails?.customerCare?.assignedAt || null,
          notes: RentedReturnProcessingDetails.customerCare?.notes || currentOrder.RentedReturnProcessingDetails?.customerCare?.notes || "",
          confirmationStatus: RentedReturnProcessingDetails.customerCare?.confirmationStatus || currentOrder.RentedReturnProcessingDetails?.customerCare?.confirmationStatus || "",
        },
        buyerPickup: {
          trackingNumber: RentedReturnProcessingDetails.buyerPickup?.trackingNumber || currentOrder.RentedReturnProcessingDetails?.buyerPickup?.trackingNumber || "",
          pickupStatus: RentedReturnProcessingDetails.buyerPickup?.pickupStatus || currentOrder.RentedReturnProcessingDetails?.buyerPickup?.pickupStatus || "",
          pickupStatusHistory: RentedReturnProcessingDetails.buyerPickup?.pickupStatusHistory || currentOrder.RentedReturnProcessingDetails?.buyerPickup?.pickupStatusHistory || [],
          assignedAt: RentedReturnProcessingDetails.buyerPickup?.assignedAt || currentOrder.RentedReturnProcessingDetails?.buyerPickup?.assignedAt || null,
          pickedUpAt: RentedReturnProcessingDetails.buyerPickup?.pickedUpAt || currentOrder.RentedReturnProcessingDetails?.buyerPickup?.pickedUpAt || null,
          proof: RentedReturnProcessingDetails.buyerPickup?.proof || currentOrder.RentedReturnProcessingDetails?.buyerPickup?.proof || [],
        },
        qualityCheck: {
          assignedTo: RentedReturnProcessingDetails.qualityCheck?.assignedTo || currentOrder.RentedReturnProcessingDetails?.qualityCheck?.assignedTo || null,
          assignedAt: RentedReturnProcessingDetails.qualityCheck?.assignedAt || currentOrder.RentedReturnProcessingDetails?.qualityCheck?.assignedAt || null,
          checkedAt: RentedReturnProcessingDetails.qualityCheck?.checkedAt || currentOrder.RentedReturnProcessingDetails?.qualityCheck?.checkedAt || null,
          qualityResult: RentedReturnProcessingDetails.qualityCheck?.qualityResult || currentOrder.RentedReturnProcessingDetails?.qualityCheck?.qualityResult || "",
          rejectionReason: RentedReturnProcessingDetails.qualityCheck?.rejectionReason || currentOrder.RentedReturnProcessingDetails?.qualityCheck?.rejectionReason || "",
          qualityCheckProof: RentedReturnProcessingDetails.qualityCheck?.qualityCheckProof || currentOrder.RentedReturnProcessingDetails?.qualityCheck?.qualityCheckProof || [],
        },
        sellerDelivery: {
          trackingNumber: RentedReturnProcessingDetails.sellerDelivery?.trackingNumber || currentOrder.RentedReturnProcessingDetails?.sellerDelivery?.trackingNumber || "",
          deliveryStatus: RentedReturnProcessingDetails.sellerDelivery?.deliveryStatus || currentOrder.RentedReturnProcessingDetails?.sellerDelivery?.deliveryStatus || "",
          deliveryStatusHistory: RentedReturnProcessingDetails.sellerDelivery?.deliveryStatusHistory || currentOrder.RentedReturnProcessingDetails?.sellerDelivery?.deliveryStatusHistory || [],
          assignedAt: RentedReturnProcessingDetails.sellerDelivery?.assignedAt || currentOrder.RentedReturnProcessingDetails?.sellerDelivery?.assignedAt || null,
          deliveredAt: RentedReturnProcessingDetails.sellerDelivery?.deliveredAt || currentOrder.RentedReturnProcessingDetails?.sellerDelivery?.deliveredAt || null,
          proof: RentedReturnProcessingDetails.sellerDelivery?.proof || currentOrder.RentedReturnProcessingDetails?.sellerDelivery?.proof || [],
        },
        warehouseId: warehouseId,
      };

      // Update buyerPickup Status History if changed
      if (
        RentedReturnProcessingDetails.buyerPickup?.pickupStatus &&
        RentedReturnProcessingDetails.buyerPickup.pickupStatus !==
          currentOrder.RentedReturnProcessingDetails?.buyerPickup?.pickupStatus
      ) {
        updatedRentedReturnProcessingDetails.buyerPickup.pickupStatusHistory = [
          ...(currentOrder.RentedReturnProcessingDetails?.buyerPickup
            ?.pickupStatusHistory || []),
          {
            status: RentedReturnProcessingDetails.buyerPickup.pickupStatus,
            timestamp: new Date(),
            updatedBy: RentedReturnProcessingDetails.buyerPickup?.updatedBy || null,
            notes: RentedReturnProcessingDetails.buyerPickup?.notes || "",
          },
        ];
      }

      // Update sellerDelivery Status History if changed
      if (
        RentedReturnProcessingDetails.sellerDelivery?.deliveryStatus &&
        RentedReturnProcessingDetails.sellerDelivery.deliveryStatus !==
          currentOrder.RentedReturnProcessingDetails?.sellerDelivery?.deliveryStatus
      ) {
        updatedRentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory = [
          ...(currentOrder.RentedReturnProcessingDetails?.sellerDelivery
            ?.deliveryStatusHistory || []),
          {
            status: RentedReturnProcessingDetails.sellerDelivery.deliveryStatus,
            timestamp: new Date(),
            updatedBy: RentedReturnProcessingDetails.sellerDelivery?.updatedBy || null,
            notes: RentedReturnProcessingDetails.sellerDelivery?.notes || "",
          },
        ];
      }

      // Handle AWBs in ShipmentLink for rented return flow
      // Buyer Pickup AWB
      if (
        RentedReturnProcessingDetails.buyerPickup?.trackingNumber &&
        RentedReturnProcessingDetails.buyerPickup.trackingNumber !==
          currentOrder.RentedReturnProcessingDetails?.buyerPickup?.trackingNumber
      ) {
        shipmentLink.awbs.push({
          type: "rentedReturnBuyerPickup",
          awbNumber: RentedReturnProcessingDetails.buyerPickup.trackingNumber,
          createdAt: new Date(),
        });
      }

      // Seller Delivery AWB (QC Fail)
      if (
        RentedReturnProcessingDetails.sellerDelivery?.trackingNumber &&
        RentedReturnProcessingDetails.sellerDelivery.trackingNumber !==
          currentOrder.RentedReturnProcessingDetails?.sellerDelivery?.trackingNumber
      ) {
        shipmentLink.awbs.push({
          type: "rentedReturnSellerDelivery",
          awbNumber: RentedReturnProcessingDetails.sellerDelivery.trackingNumber,
          createdAt: new Date(),
        });
      }

      // NEW: For QC Fail in rented return flow - create forward shipment to seller (full logic, no skip)
      if (
        RentedReturnProcessingDetails.qualityCheck?.qualityResult === "Fail" &&
        !RentedReturnProcessingDetails.sellerDelivery?.trackingNumber
      ) {
        const order = await Order.findById(orderId)
          .populate("products.product")
          .populate("buyer");
        if (!order) {
          return res
            .status(404)
            .json({ success: false, message: "Order not found" });
        }

        const sellerEmail =
          order.products[0]?.product?.seller?.email ||
          process.env.DEFAULT_SELLER_EMAIL;
        const itemName = order.products[0].product.name;
        const reason =
          RentedReturnProcessingDetails.qualityCheck?.rejectionReason || "Quality fail";
        const damageImage =
          RentedReturnProcessingDetails.qualityCheck?.qualityCheckProof?.[0]?.images?.[0] ||
          "https://example.com/default-damage.jpg";

        await notifyQualityFail(sellerEmail, itemName, reason, damageImage);

        const sellerAddress = {
          name: order.products[0]?.product?.seller?.name || "Seller",
          mob_no_country_code:
            order.products[0]?.product?.pickupAddress?.mob_no_country_code ||
            "971",
          mobile_number:
            order.products[0]?.product?.seller?.phone || "501234567",
          house_no: order.products[0]?.product?.pickupAddress?.house_no || "",
          building_name:
            order.products[0]?.product?.pickupAddress?.building_name || "",
          area:
            order.products[0]?.product?.pickupAddress?.area || "",
          landmark:
            order.products[0]?.product?.pickupAddress?.landmark ||
            "",
          city: order.products[0]?.product?.pickupAddress?.city || "Dubai",
          address_type:
            order.products[0]?.product?.pickupAddress?.address_type || "Normal",
        };

        const warehouseAddress = {
          name: warehouse.name,
          mob_no_country_code: warehouse.mob_no_country_code || "971",
          mobile_number: warehouse.mobile_number,
          house_no: warehouse.house_no,
          building_name: warehouse.building_name,
          area: warehouse.area,
          landmark: warehouse.landmark,
          city: warehouse.city,
          address_type: warehouse.address_type || "Normal",
        };

        const forwardPayload = {
          delivery_type: "Next Day",
          load_type: "Non-document",
          consignment_type: "FORWARD",
          description: `Rented Return for rejected Order #${orderId} due to ${reason}`,
          weight:
            order.products.reduce((sum, p) => sum + (p.weight || 1), 0) || 2,
          payment_type: "PREPAID",
          cod_amount: 0,
          num_pieces: order.products.length || 1,
          customer_reference_number: orderId,
          origin_address_name: warehouseAddress.name,
          origin_address_mob_no_country_code:
            warehouseAddress.mob_no_country_code,
          origin_address_mobile_number: warehouseAddress.mobile_number,
          origin_address_house_no: warehouseAddress.house_no,
          origin_address_building_name: warehouseAddress.building_name,
          origin_address_area: warehouseAddress.area,
          origin_address_landmark: warehouseAddress.landmark,
          origin_address_city: warehouseAddress.city,
          origin_address_type: warehouseAddress.address_type,
          destination_address_name: sellerAddress.name,
          destination_address_mob_no_country_code:
            sellerAddress.mob_no_country_code,
          destination_address_mobile_number: sellerAddress.mobile_number,
          destination_address_house_no: sellerAddress.house_no,
          destination_address_building_name: sellerAddress.building_name,
          destination_address_area: sellerAddress.area,
          destination_address_landmark: sellerAddress.landmark,
          destination_address_city: sellerAddress.city,
          destination_address_type: sellerAddress.address_type,
          pickup_date: new Date().toISOString().split("T")[0],
          rejectionReason: reason,
          uploadphotos: damageImage,
        };

        const { createRentedReturnForwardShipment } = require("./shipmentController");
        const response = await createRentedReturnForwardShipment({ body: forwardPayload }, res); // Use rented-specific createRentedReturnForwardShipment
        updatedRentedReturnProcessingDetails.sellerDelivery.trackingNumber =
          response.awbNo;
        updatedRentedReturnProcessingDetails.sellerDelivery.deliveryStatus =
          "Pickup Scheduled";
        updatedRentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory =
          [
            ...(currentOrder.RentedReturnProcessingDetails?.sellerDelivery
              ?.deliveryStatusHistory || []),
            { status: "Pickup Scheduled", timestamp: new Date() },
          ];

        // Add QC Reject AWB to ShipmentLink
        shipmentLink.awbs.push({
          type: "rentedReturnQCReject",
          awbNumber: response.awbNo,
          createdAt: new Date(),
        });

        updateData.orderStatus = "Rented Return QC-Rejected Scheduled"; // Adjust status as per your enum
        const lastStatus =
          currentOrder.orderStatusHistory?.slice(-1)[0]?.status;
        if (lastStatus !== "Rented Return QC-Rejected Scheduled") {
          updateData.orderStatusHistory = [
            ...(currentOrder.orderStatusHistory || []),
            { status: "Rented Return QC-Rejected Scheduled", timestamp: new Date() },
          ];
        }

        await notifyReverseShipment(sellerEmail, orderId, response.awbNo);
      }

      // Save ShipmentLink if any AWBs were added
      if (shipmentLink.isModified("awbs")) {
        await shipmentLink.save();
        console.log("ShipmentLink updated for rented return:", shipmentLink);
      }

      updateData.RentedReturnProcessingDetails = updatedRentedReturnProcessingDetails;
    }

    updateData.orderStatusHistory =
      updateData.orderStatusHistory || currentOrder.orderStatusHistory || [];

    const order = await Order.findByIdAndUpdate(
      orderId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    console.log(
      "Final updateData.orderStatusHistory:",
      updateData.orderStatusHistory
    );
    console.log("Updated orderStatusHistory:", order.orderStatusHistory);
    if (orderStatus && oldStatus !== orderStatus) {
      try {
        console.log(
          `🔔 Triggering notification for rented return status change: ${oldStatus} -> ${orderStatus}`
        );
        await sendOrderStatusNotification({
          orderId: orderId,
          status: orderStatus,
        });
      } catch (notifError) {
        console.error("Notification send failed:", notifError);
      }
    }
    res
      .status(200)
      .json({ success: true, message: "Rented return order updated successfully", order });
  } catch (error) {
    console.error("Error updating rented return order:", error);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

exports.getUserOrders = async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ buyer: userId })
      .populate({
        path: "products.product",
        populate: [{ path: "brand" }, { path: "condition" }, { path: "size" }],
      })
      .populate("shippingAddress")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Orders fetched successfully",
      orders,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching orders",
      error: error.message,
      stack: error.stack,
    });
  }
};

exports.getCo2UserOrders = async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ buyer: userId }).populate(
      "products.product"
    );

    const formattedOrders = orders.map((order) => {
      let productImage = null;
      if (
        order.products &&
        order.products.length > 0 &&
        order.products[0].product &&
        order.products[0].product.images &&
        order.products[0].product.images.length > 0
      ) {
        productImage = order.products[0].product.images[0];
      }
      return {
        productImage,
        paidAt: order.paidAt,
        co2Saved: order.co2Saved || 0,
      };
    });

    res.status(200).json({
      message: "Order details fetched successfully",
      orders: formattedOrders,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching orders",
      error: error.message,
    });
  }
};

exports.getOrderDetails = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId)
      .populate({
        path: "products.product",
        populate: [
          { path: "brand" },
          { path: "condition" },
          { path: "size" },
          { path: "seller" },
          { path: "pickupAddress" },
        ],
      })
      .populate("buyer")
      .populate("shippingAddress")
      .populate("pickupLocation")
      .populate("dropLocation")
      .populate("invoice")
      .populate("pickupAgentAssigned", "name email")
      .populate("QualitycheckAssignedTo", "name email")
      .populate("CustomerCareAssignedTo", "name email")
      .populate("deliveryAgentAssigned", "name email");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order details fetched successfully",
      order,
    });
  } catch (error) {
    console.error("Error fetching order details:", error);
    res.status(500).json({
      message: "Error fetching order details",
      error: error.message,
    });
  }
};

exports.getAllOrderDetails = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate({
        path: "products.product",
        populate: [
          { path: "condition" },
          { path: "size" },
          { path: "seller" },
          { path: "pickupAddress" },
          { path: "warehouse" },
          { path: "color" },
          { path: "brand" },
          { path: "rent.rentedBy" },
        ],
      })
      .populate("buyer")
      .populate("shippingAddress")
      .populate("pickupAgentAssigned", "name email")
      .populate("QualitycheckAssignedTo", "name email")
      .populate("CustomerCareAssignedTo", "name email")
      .populate("deliveryAgentAssigned", "name email")
      .populate("pickupLocation", "address city state")
      .populate("dropLocation", "street city state zipCode country")
      .sort({ createdAt: -1 });

    if (orders.length === 0) {
      return res.status(404).json({ message: "No orders found" });
    }

    res.status(200).json({
      message: "Order details fetched successfully",
      orders,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching order details",
      error: error.message,
      stack: error.stack,
    });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const { id } = req.params; // Order ID from URL: /order/:id

    // Validate ObjectId (optional but recommended)
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ message: "Invalid Order ID format" });
    }

    const order = await Order.findById(id)
      .populate({
        path: "products.product",
        populate: [
          { path: "condition" },
          { path: "size" },
          { path: "seller" },
          { path: "pickupAddress" },
          { path: "warehouse" },
          { path: "color" },
          { path: "brand" },
          { path: "rent.rentedBy" },
        ],
      })
      .populate("buyer")
      .populate("shippingAddress")
      .populate("pickupAgentAssigned", "name email")
      .populate("QualitycheckAssignedTo", "name email")
      .populate("CustomerCareAssignedTo", "name email")
      .populate("deliveryAgentAssigned", "name email")
      .populate("pickupLocation", "address city state")
      .populate("dropLocation", "street city state zipCode country");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order fetched successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching order",
      error: error.message,
    });
  }
};

exports.buyerReturnDetailUpdate = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { condition, reasons, reimbursement } = req.body;

    // Validate input
    if (
      !condition ||
      !reasons ||
      !Array.isArray(reasons) ||
      reasons.length === 0 ||
      !reimbursement
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    // Prevent multiple returns
    if (order.orderStatus === "Buyer Wanted Return Item") {
      return res.status(400).json({ message: "Return already requested" });
    }

    // Update only buyerReturnDetail + orderStatus
    const now = new Date();

    order.processingDetails.buyerReturnDetail = {
      condition,
      reasons,
      reimbursement,
      returnInitiatedAt: now,
      status: "Pickup Scheduled",
      statusHistory: [{ status: "Pickup Scheduled", timestamp: now }],
      trackingNumber: "",
    };

    // Update order status
    order.orderStatus = "Buyer Wanted Return Item";
    order.statusUpdatedAt = now;

    // Add to history (deduplicate)
    const lastStatus = order.orderStatusHistory?.slice(-1)[0]?.status;
    if (lastStatus !== "Buyer Wanted Return Item") {
      order.orderStatusHistory.push({
        status: "Buyer Wanted Return Item",
        timestamp: now,
      });
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: "Return request submitted successfully",
      order,
    });
  } catch (error) {
    console.error("Error in buyerReturnDetailUpdate:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.getCancelledOrders = async (req, res) => {
  try {
    // Find orders with status 'cancelled' for the user
    const orders = await Order.find({
      orderStatus: "Cancelled",
    })
      .populate({
        path: "products.product",
        populate: [{ path: "brand" }, { path: "condition" }, { path: "size" }],
      })
      .populate("shippingAddress")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Cancelled orders fetched successfully",
      orders,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching cancelled orders",
      error: error.message,
      stack: error.stack,
    });
  }
};

exports.getAllOrderSellerBuyer = async (req, res) => {
  try {
    // Fetch orders with necessary population
    const orders = await Order.find({})
      .populate({
        path: "products.product",
        populate: [
          { path: "seller", select: "name email phone" }, // Removed 'location' as it's not reliable
          {
            path: "pickupAddress",
            select: "house_no building_name area city country",
          }, // Populate pickupAddress
        ],
        select: "name quantity",
      })
      .populate("buyer", "name email phone")
      .populate("shippingAddress", "house_no building_name area city country")
      .sort({ createdAt: -1 });

    if (orders.length === 0) {
      return res.status(404).json({ message: "No orders found" });
    }

    // Process orders to include only required fields
    const processedOrders = await Promise.all(
      orders.map(async (order) => {
        // Count total orders for the buyer
        const buyerOrderCount = await Order.countDocuments({
          buyer: order.buyer._id,
        });

        // Get unique sellers from products and count their orders
        const sellerIds = [
          ...new Set(
            order.products.map((p) => p.product.seller._id.toString())
          ),
        ];
        const sellerOrderCounts = await Promise.all(
          sellerIds.map(async (sellerId) => {
            const count = await Order.countDocuments({
              "products.product.seller": sellerId,
            });
            return { sellerId, count };
          })
        );

        // Map seller order counts to seller IDs
        const sellerOrderCountMap = Object.fromEntries(
          sellerOrderCounts.map(({ sellerId, count }) => [sellerId, count])
        );

        // Calculate total quantity for the order
        const totalQuantity = order.products.reduce(
          (sum, p) => sum + p.quantity,
          0
        );

        // Format buyer address
        const buyerAddress = order.shippingAddress
          ? `${order.shippingAddress.house_no || ""}, ${
              order.shippingAddress.building_name || ""
            }, ${order.shippingAddress.area || ""}, ${
              order.shippingAddress.city || ""
            }, ${order.shippingAddress.country || ""}`
              .trim()
              .replace(/, ,/g, ",")
              .replace(/,$/, "")
          : "N/A";

        return {
          orderId: order._id,
          buyer: {
            name: order.buyer.name,
            contact: {
              email: order.buyer.email,
              phone: order.buyer.phone,
            },
            orders: buyerOrderCount,
            location: buyerAddress,
          },
          sellers: order.products.map((p) => ({
            name: p.product.seller.name,
            contact: {
              email: p.product.seller.email,
              phone: p.product.seller.phone,
            },
            orders: sellerOrderCountMap[p.product.seller._id.toString()] || 0,
            location: p.product.pickupAddress
              ? `${p.product.pickupAddress.house_no || ""}, ${
                  p.product.pickupAddress.building_name || ""
                }, ${p.product.pickupAddress.area || ""}, ${
                  p.product.pickupAddress.city || ""
                }, ${p.product.pickupAddress.country || ""}`
                  .trim()
                  .replace(/, ,/g, ",")
                  .replace(/,$/, "")
              : "N/A",
          })),
          products: order.products.map((p) => ({
            name: p.product.name,
            quantity: p.quantity,
          })),
          totalQuantity,
        };
      })
    );

    res.status(200).json({
      message: "Order details fetched successfully",
      orders: processedOrders,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching order details",
      error: error.message,
      stack: error.stack,
    });
  }
};

exports.returnOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    // Validate if order contains rental products
    if (!order.products.some((p) => p.isRental)) {
      return res
        .status(400)
        .json({ message: "Order does not contain rental products" });
    }

    // Assign pickup agent for return
    const pickupAgent = req.body.pickupAgentAssigned || null;
    if (pickupAgent) {
      order.pickupAgentAssigned = pickupAgent;
      order.pickupAgentAssignedDate = new Date();
    }

    order.returnDetails = {
      condition: req.body.condition,
      reasons: req.body.reasons,
      pickupMethod: req.body.pickupMethod,
      reimbursementMethod: req.body.reimbursementMethod,
      returnStatus: "Pending",
      returnDate: new Date(),
    };
    order.orderStatus = "Customer Care";
    order.statusUpdatedAt = new Date();

    // Perform quality check if provided
    if (req.body.qualityCheckProof) {
      order.qualityCheckProof = req.body.qualityCheckProof;
      order.QualitycheckAssignedTo = req.body.qualityCheckAssignedTo || null;
      order.QualitycheckAssignedDate = new Date();
      order.QualitycheckDoneDate = new Date();

      // Update deposit refund status
      const qualityCheckPassed = req.body.qualityCheckProof.every(
        (proof) => proof.status === "Completed"
      );
      order.depositRefunded = qualityCheckPassed;
    }

    const updatedOrder = await order.save();

    // Update Product.rent status
    for (const product of order.products) {
      if (product.isRental) {
        await Product.findByIdAndUpdate(product.product, {
          $set: { "rent.$[elem].status": "Completed" },
          arrayFilters: [{ "elem.order": order._id }],
        });
      }
    }

    res
      .status(200)
      .json({ message: "Return request submitted", order: updatedOrder });
  } catch (error) {
    res.status(500).json({
      message: "Error submitting return request",
      error: error.message,
    });
  }
};

exports.trackOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId).select(
      "orderStatus tentativeDelivery"
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order status fetched successfully",
      status: order.orderStatus,
      tentativeDelivery: order.tentativeDelivery,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error tracking order",
      error: error.message,
      stack: error.stack, // Add stack for debugging
    });
  }
};
