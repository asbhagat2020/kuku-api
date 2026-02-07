const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/user');
const Product = require('../models/product');
const Order = require('../models/order');


exports.addReview = async (req, res) => {
  try {
    const { orderId, productId, productRating, productDescription, sellerRating, sellerReview } = req.body;
    const userId = req.user._id; // Assuming user is authenticated

    // Log request for debugging
    console.log("Request received:", {
      orderId,
      productId,
      userId: userId.toString(),
      timestamp: new Date().toISOString(),
    });

    // Validate inputs
    if (!mongoose.isValidObjectId(orderId) || !mongoose.isValidObjectId(productId)) {
      console.log("Invalid ObjectId:", { orderId, productId });
      return res.status(400).json({ message: "Invalid order or product ID" });
    }

    // Ensure userId is safe for comparison
    let userObjectId = userId;
    if (!(userId instanceof mongoose.Types.ObjectId) && mongoose.isValidObjectId(userId)) {
      userObjectId = new mongoose.Types.ObjectId(userId);
    } else if (!mongoose.isValidObjectId(userId)) {
      console.log("Invalid userId format:", { userId });
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    // Find the order using top-level orderId
    const order = await Order.findOne({
      _id: orderId,
      buyer: userObjectId,
      orderStatus: "Delivered",
    })
      .populate("products.product")
      .lean();

    if (!order) {
      console.log("Order not found or conditions not met:", {
        orderId,
        userId: userObjectId.toString(),
        orderStatus: "Delivered",
      });
      return res.status(400).json({
        message: "No valid delivered order found. Verify order ID, buyer ID, or order status.",
      });
    }

    console.log("Order found:", {
      orderId: order._id.toString(),
      buyer: order.buyer.toString(),
      status: order.orderStatus,
      sellerRating: order.sellerRating,
      hasSellerRating: order.hasOwnProperty('sellerRating'),
    });

    // Check if the product exists in the order
    const productInOrder = order.products.find(
      (p) => p.product && p.product._id.toString() === productId
    );
    if (!productInOrder) {
      console.log("Product not found in order:", { productId });
      return res.status(400).json({ message: "Product not found in this order" });
    }

    // Find the product
    const product = await Product.findById(productId);
    if (!product) {
      console.log("Product not found in database:", { productId });
      return res.status(404).json({ message: "Product not found" });
    }

    console.log("Product found:", { productId, seller: product.seller?.toString() });

    // Get seller ID from product
    const sellerId = product.seller;
    if (!mongoose.isValidObjectId(sellerId)) {
      console.log("Invalid seller ID:", { sellerId });
      return res.status(400).json({ message: "Invalid seller ID" });
    }
    const seller = await User.findById(sellerId);
    if (!seller) {
      console.log("Seller not found:", { sellerId });
      return res.status(404).json({ message: "Seller not found" });
    }

    console.log("Seller found:", { sellerId: sellerId.toString(), sellerName: seller.name });

    // Check for existing product review
    const existingProductReview = product.reviews.find(
      (review) => review.buyer.toString() === userObjectId.toString()
    );
    if (existingProductReview) {
      console.log("Duplicate product review detected:", { buyer: userObjectId.toString(), productId });
      return res.status(400).json({ message: "You have already reviewed this product" });
    }

    // Check for existing seller review in this order
    if (order.hasOwnProperty('sellerRating') && typeof order.sellerRating === 'number') {
      console.log("Duplicate seller review detected:", {
        orderId,
        buyer: userObjectId.toString(),
        existingSellerRating: order.sellerRating,
      });
      return res.status(400).json({ message: "You have already reviewed this seller for this order" });
    }

    // Start a session for atomic updates
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Add product review
      if (productRating && productDescription) {
        if (productRating < 1 || productRating > 5) {
          console.log("Invalid product rating:", { productRating });
          throw new Error("Product rating must be between 1 and 5");
        }
        product.reviews.push({
          buyer: userObjectId,
          rating: productRating,
          description: productDescription,
          createdAt: new Date(),
        });
        await product.save({ session });
        console.log("Product review saved:", { productId, rating: productRating });
      }

      // Add seller review
      if (sellerRating && sellerReview) {
        if (sellerRating < 1 || sellerRating > 5) {
          console.log("Invalid seller rating:", { sellerRating });
          throw new Error("Seller rating must be between 1 and 5");
        }
        await Order.updateOne(
          { _id: orderId, buyer: userObjectId },
          { $set: { sellerRating, sellerReview } },
          { session }
        ).catch((err) => {
          console.error("Order update failed:", err.message);
          throw err;
        });
        console.log("Seller review saved:", { orderId, sellerRating });

        // Update seller's average rating
        const sellerOrders = await Order.find(
          {
            "products.product": { $in: await Product.find({ seller: sellerId }).distinct("_id").session(session) },
            sellerRating: { $ne: null },
          },
          null,
          { session }
        ).lean();
        const avgSellerRating =
          sellerOrders.length > 0
            ? sellerOrders.reduce((sum, ord) => sum + ord.sellerRating, 0) / sellerOrders.length
            : 0;
        await User.updateOne(
          { _id: sellerId },
          { $set: { averageSellerRating: Number(avgSellerRating.toFixed(1)) } },
          { session }
        ).catch((err) => {
          console.error("User update failed:", err.message);
          throw err;
        });
        console.log("Seller average rating updated:", { sellerId: sellerId.toString(), avgSellerRating });
      }

      await session.commitTransaction();
      console.log("Transaction committed successfully");
      return res.status(200).json({ message: "Review submitted successfully" });
    } catch (error) {
      await session.abortTransaction();
      console.error("Transaction failed:", { error: error.message, stack: error.stack });
      throw error;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error("Error in addReview:", { error: error.message, stack: error.stack });
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};



exports.getBuyerProductReviews = async (req, res) => {
  try {
    if (!req.user) {
      console.log("Authentication failed: req.user is undefined");
      return res.status(401).json({ message: "Authentication required. Please log in." });
    }

    if (!req.user._id) {
      console.log("Authentication failed: req.user._id is undefined", req.user);
      return res.status(401).json({ message: "Invalid user authentication data." });
    }

    const userId = req.user._id;
    console.log("Request received for user reviews:", { userId: userId.toString() });

    let reviewsData = [];

    // 1. Get products user has bought (buyer perspective)
    const buyerOrders = await Order.find({
      buyer: userId,
      orderStatus: 'Delivered',
    }).populate('products.product').lean();

    console.log("Buyer orders found:", buyerOrders.length);

    if (buyerOrders && buyerOrders.length > 0) {
      const productIds = [...new Set(buyerOrders.flatMap(order => 
        order.products && order.products.length > 0 
          ? order.products.map(p => p.product && p.product._id ? p.product._id.toString() : null).filter(id => id)
          : []
      ))];

      console.log("Product IDs from buyer orders:", productIds);

      if (productIds.length > 0) {
        const buyerProducts = await Product.find({
          _id: { $in: productIds },
        })
          .select('name images reviews averageRating seller')
          .populate('reviews.buyer', 'username ProfileImg')
          .populate('seller', '_id')
          .lean();

        console.log("Buyer products found:", buyerProducts.length);

        buyerProducts.forEach((product, index) => {
          console.log(`Processing buyer product ${index + 1}:`, {
            productId: product._id,
            name: product.name,
            hasReviews: !!product.reviews,
            reviewsType: typeof product.reviews,
            reviewsLength: product.reviews ? product.reviews.length : 'N/A',
            reviewsIsArray: Array.isArray(product.reviews)
          });

          const relatedOrder = buyerOrders.find(order =>
            order.products.some(p => p.product && p.product._id.toString() === product._id.toString())
          );
          
          // Add extra safety checks
          const productReviews = Array.isArray(product.reviews) ? product.reviews : [];
          console.log(`Product ${product._id} reviews after safety check:`, productReviews.length);
          
          const userHasReviewed = productReviews.some(review => {
            const hasValidBuyer = review.buyer && review.buyer._id;
            const isCurrentUser = hasValidBuyer && review.buyer._id.toString() === userId.toString();
            console.log(`Review check for product ${product._id}:`, {
              hasValidBuyer,
              isCurrentUser,
              reviewBuyerId: hasValidBuyer ? review.buyer._id.toString() : 'N/A',
              currentUserId: userId.toString()
            });
            return isCurrentUser;
          });
          
          const userReviews = productReviews
            .filter(review => {
              const hasValidBuyer = review.buyer && review.buyer._id;
              const isCurrentUser = hasValidBuyer && review.buyer._id.toString() === userId.toString();
              return isCurrentUser;
            })
            .map(review => ({
              buyerId: review.buyer._id.toString(),
              buyerUsername: review.buyer.username || 'Unknown User',
              buyerImage: review.buyer.ProfileImg || 'No image available',
              rating: review.rating || 0,
              description: review.description || 'No description',
              createdAt: review.createdAt || new Date(),
            }));

          reviewsData.push({
            productId: product._id,
            productName: product.name || 'Unnamed Product',
            productImage: product.images || [],
            averageRating: product.averageRating || 0,
            sellerId: product.seller && product.seller._id ? product.seller._id.toString() : 'unknown',
            orderId: relatedOrder ? relatedOrder._id : null,
            buyerId: userId.toString(),
            hasReviewed: userHasReviewed,
            reviews: userReviews,
            userRole: 'buyer'
          });
        });
      }
    }

    // 2. Get products user has sold with reviews (seller perspective)
    console.log("Looking for seller products...");
    const sellerProducts = await Product.find({
      seller: userId,
    })
      .select('name images reviews averageRating seller')
      .populate('reviews.buyer', 'username ProfileImg')
      .lean();

    console.log("Seller products found:", sellerProducts.length);

    if (sellerProducts && sellerProducts.length > 0) {
      for (const [index, product] of sellerProducts.entries()) {
        console.log(`Processing seller product ${index + 1}:`, {
          productId: product._id,
          name: product.name,
          hasReviews: !!product.reviews,
          reviewsType: typeof product.reviews,
          reviewsLength: product.reviews ? product.reviews.length : 'N/A',
          reviewsIsArray: Array.isArray(product.reviews)
        });

        // Add extra safety checks
        const productReviews = Array.isArray(product.reviews) ? product.reviews : [];
        
        if (productReviews.length === 0) {
          console.log(`Skipping seller product ${product._id} - no reviews`);
          continue;
        }

        // Find orders that contain this product and are delivered
        const orders = await Order.find({
          'products.product': product._id,
          orderStatus: 'Delivered'
        }).lean();

        console.log(`Found ${orders.length} delivered orders for seller product ${product._id}`);

        // Group reviews by buyer to avoid duplicates
        const reviewsByBuyer = {};
        productReviews.forEach(review => {
          if (review.buyer && review.buyer._id) {
            const buyerId = review.buyer._id.toString();
            if (!reviewsByBuyer[buyerId]) {
              reviewsByBuyer[buyerId] = [];
            }
            reviewsByBuyer[buyerId].push(review);
          }
        });

        console.log(`Grouped reviews by ${Object.keys(reviewsByBuyer).length} buyers for product ${product._id}`);

        // Create review data for each buyer
        Object.keys(reviewsByBuyer).forEach(buyerId => {
          const buyerReviews = reviewsByBuyer[buyerId];
          const relatedOrder = orders.find(order => 
            order.buyer.toString() === buyerId
          );

          reviewsData.push({
            productId: product._id,
            productName: product.name || 'Unnamed Product',
            productImage: product.images || [],
            averageRating: product.averageRating || 0,
            sellerId: userId.toString(),
            orderId: relatedOrder ? relatedOrder._id : null,
            buyerId: buyerId,
            hasReviewed: true,
            reviews: buyerReviews.map(review => ({
              buyerId: review.buyer._id.toString(),
              buyerUsername: review.buyer.username || 'Unknown User',
              buyerImage: review.buyer.ProfileImg || 'No image available',
              rating: review.rating || 0,
              description: review.description || 'No description',
              createdAt: review.createdAt || new Date(),
            })),
            userRole: 'seller'
          });
        });
      }
    }

    console.log("Final reviewsData length:", reviewsData.length);

    if (reviewsData.length === 0) {
      console.log("No products or reviews found for user:", { userId: userId.toString() });
      return res.status(204).json({ message: "No products or reviews found" });
    }

    console.log("User reviews fetched successfully:", { 
      userId: userId.toString(), 
      totalItems: reviewsData.length,
      buyerItems: reviewsData.filter(item => item.userRole === 'buyer').length,
      sellerItems: reviewsData.filter(item => item.userRole === 'seller').length
    });
    
    return res.status(200).json(reviewsData);
  } catch (error) {
    console.error("Error in getUserProductReviews:", { 
      error: error.message, 
      stack: error.stack,
      line: error.stack.split('\n')[1] // Show the specific line that failed
    });
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};



exports.editReview = async (req, res) => {
  try {
    const { orderId, productId, productRating, productDescription, sellerRating, sellerReview } = req.body;
    const userId = req.user._id; // Assuming user is authenticated

    // Log request for debugging
    console.log("Edit review request received:", {
      orderId,
      productId,
      userId: userId.toString(),
      timestamp: new Date().toISOString(),
    });

    // Validate inputs
    if (!mongoose.isValidObjectId(orderId) || !mongoose.isValidObjectId(productId)) {
      console.log("Invalid ObjectId:", { orderId, productId });
      return res.status(400).json({ message: "Invalid order or product ID" });
    }

    // Ensure userId is safe for comparison
    let userObjectId = userId;
    if (!(userId instanceof mongoose.Types.ObjectId) && mongoose.isValidObjectId(userId)) {
      userObjectId = new mongoose.Types.ObjectId(userId);
    } else if (!mongoose.isValidObjectId(userId)) {
      console.log("Invalid userId format:", { userId });
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    // Find the order
    const order = await Order.findOne({
      _id: orderId,
      buyer: userObjectId,
      orderStatus: "Delivered",
    })
      .populate("products.product")
      .lean();

    if (!order) {
      console.log("Order not found or conditions not met:", {
        orderId,
        userId: userObjectId.toString(),
        orderStatus: "Delivered",
      });
      return res.status(400).json({
        message: "No valid delivered order found. Verify order ID, buyer ID, or order status.",
      });
    }

    // Check if the product exists in the order
    const productInOrder = order.products.find(
      (p) => p.product && p.product._id.toString() === productId
    );
    if (!productInOrder) {
      console.log("Product not found in order:", { productId });
      return res.status(400).json({ message: "Product not found in this order" });
    }

    // Find the product
    const product = await Product.findById(productId);
    if (!product) {
      console.log("Product not found in database:", { productId });
      return res.status(404).json({ message: "Product not found" });
    }

    // Get seller ID from product
    const sellerId = product.seller;
    if (!mongoose.isValidObjectId(sellerId)) {
      console.log("Invalid seller ID:", { sellerId });
      return res.status(400).json({ message: "Invalid seller ID" });
    }
    const seller = await User.findById(sellerId);
    if (!seller) {
      console.log("Seller not found:", { sellerId });
      return res.status(404).json({ message: "Seller not found" });
    }

    // Check for existing product review
    const existingProductReview = product.reviews.find(
      (review) => review.buyer.toString() === userObjectId.toString()
    );
    if (!existingProductReview && (productRating || productDescription)) {
      console.log("No existing product review found:", { buyer: userObjectId.toString(), productId });
      return res.status(400).json({ message: "No existing product review to edit" });
    }

    // Check for existing seller review
    if (!(order.hasOwnProperty('sellerRating') && typeof order.sellerRating === 'number') && 
        (sellerRating || sellerReview)) {
      console.log("No existing seller review found:", {
        orderId,
        buyer: userObjectId.toString(),
      });
      return res.status(400).json({ message: "No existing seller review to edit" });
    }

    // Start a session for atomic updates
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Update product review
      if (productRating || productDescription) {
        if (productRating && (productRating < 1 || productRating > 5)) {
          console.log("Invalid product rating:", { productRating });
          throw new Error("Product rating must be between 1 and 5");
        }
        
        const updateFields = {};
        if (productRating) updateFields['reviews.$.rating'] = productRating;
        if (productDescription) updateFields['reviews.$.description'] = productDescription;
        updateFields['reviews.$.createdAt'] = new Date();

        await Product.updateOne(
          { 
            _id: productId,
            'reviews.buyer': userObjectId 
          },
          { 
            $set: updateFields
          },
          { session }
        ).catch((err) => {
          console.error("Product review update failed:", err.message);
          throw err;
        });
        console.log("Product review updated:", { productId, updatedFields: updateFields });
      }

      // Update seller review
      if (sellerRating || sellerReview) {
        if (sellerRating && (sellerRating < 1 || sellerRating > 5)) {
          console.log("Invalid seller rating:", { sellerRating });
          throw new Error("Seller rating must be between 1 and 5");
        }

        const updateFields = {};
        if (sellerRating) updateFields.sellerRating = sellerRating;
        if (sellerReview) updateFields.sellerReview = sellerReview;

        await Order.updateOne(
          { _id: orderId, buyer: userObjectId },
          { $set: updateFields },
          { session }
        ).catch((err) => {
          console.error("Order update failed:", err.message);
          throw err;
        });
        console.log("Seller review updated:", { orderId, updatedFields: updateFields });

        // Update seller's average rating
        const sellerOrders = await Order.find(
          {
            "products.product": { $in: await Product.find({ seller: sellerId }).distinct("_id").session(session) },
            sellerRating: { $ne: null },
          },
          null,
          { session }
        ).lean();
        const avgSellerRating =
          sellerOrders.length > 0
            ? sellerOrders.reduce((sum, ord) => sum + ord.sellerRating, 0) / sellerOrders.length
            : 0;
        await User.updateOne(
          { _id: sellerId },
          { $set: { averageSellerRating: Number(avgSellerRating.toFixed(1)) } },
          { session }
        ).catch((err) => {
          console.error("User update failed:", err.message);
          throw err;
        });
        console.log("Seller average rating updated:", { sellerId: sellerId.toString(), avgSellerRating });
      }

      await session.commitTransaction();
      console.log("Transaction committed successfully");
      return res.status(200).json({ message: "Review updated successfully" });
    } catch (error) {
      await session.abortTransaction();
      console.error("Transaction failed:", { error: error.message, stack: error.stack });
      throw error;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error("Error in editReview:", { error: error.message, stack: error.stack });
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

