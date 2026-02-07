// const Offer = require("../models/offer");
// const Product = require("../models/product");
// const sizes = require("../models/sizes");


// exports.createOffer = async (req, res) => {
//   const { productId } = req.params;
//   const { offerPrice, seller } = req.body;
//   const buyer = req.user._id;

//   try {
//     // Check if the product exists
//     const product = await Product.findById(productId);
//     if (!product) {
//       return res.status(404).json({ message: "Product not found" });
//     }

//     // Find all offers made by this buyer for this product
//     const userOffers = await Offer.findOne({ product: productId, buyer });

//     // If no offers exist, create a new offer
//     if (!userOffers) {
//       const newOffer = new Offer({
//         seller,
//         buyer,
//         product: productId,
//         offerPrice,
//         status: "Pending",
//         statusHistory: [
//           {
//             sellerID: seller,
//             buyerID: buyer,
//             status: "Pending",
//             timestamp: new Date(),
//             Amount: offerPrice,
//           },
//         ],
//       });

//       await newOffer.save();
//       return res.status(200).json({ message: "Offer created successfully", offer: newOffer });
//     }

//     // Count how many offers were rejected
//     const rejectedOffersCount = userOffers.statusHistory.filter(
//       (status) => status.status === "Rejected"
//     ).length;

//     // Check if there is an existing non-rejected offer
//     const hasPendingOrAcceptedOffer = userOffers.statusHistory.some(
//       (status) => status.status !== "Rejected"
//     );

//     if (hasPendingOrAcceptedOffer) {
//       return res.status(400).json({ message: "You already have an active offer for this product" });
//     }

//     if (rejectedOffersCount >= 3) {
//       return res.status(400).json({ message: "You can only make 3 offers after rejections" });
//     }

//     // Update existing offer with a new "Pending" offer in the status history
//     userOffers.statusHistory.push({
//       sellerID: seller,
//       buyerID: buyer,
//       status: "Pending",
//       timestamp: new Date(),
//       Amount: offerPrice,
//     });

//     userOffers.offerPrice = offerPrice;  // Update the offer price
//     userOffers.status = "Pending";  // Ensure the offer status is set to Pending

//     const updatedOffer = await userOffers.save();

//     return res.status(200).json({ message: "Offer updated successfully", offer: updatedOffer });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ error: error.message });
//   }
// };

// exports.getOffersByUser = async (req, res) => {
//   const userId = req.user._id;
//   console.log("userId", userId);

//   try {
//     const offers = await Offer.find({
//       $or: [{ seller: userId }, { buyer: userId }],
//     })
//       .populate("seller", "username email _id avatar name ProfileImg")
//       .populate("buyer", "username email _id avatar name ProfileImg")
//       .populate("product", "images price name size")
//       .populate("product.size", "sizeName status")
//       .sort({ offeredAt: -1 });
//     for (const offer of offers) {
//       // Manually populate the size field
//       const size = await sizes.findById(offer.product.size);  // Get size details by size ObjectId
//       offer.product.size = size;  // Assign the size details to the product
//     }
//     console.log("offers", offers);

//     // Filter out offers where the seller is the logged-in user
//     let filteredOffers = offers.filter(
//       (offer) => offer.buyer._id.toString() === userId.toString()
//     );
//     console.log("filteredOffers1", filteredOffers);
//     var userRejections
//     // ✅ Filter out offers that have been rejected 3+ times by this user or accepted by the seller
//     filteredOffers = filteredOffers.filter((offer) => {
//       // Hide offers accepted by the seller
//       if (offer.status === "Accepted") return false;
//       console.log("filteredOffers2", filteredOffers);

//       // Hide offers rejected 3+ times by this user
//       if (offer.statusHistory > 3) return true; // Keep if no statusHistory

//       userRejections = offer.statusHistory.filter(
//         (entry) =>
//           entry.
//             buyerID.toString() === userId.toString() &&
//           entry.status === "Rejected"
//       ).length;
//       console.log("userRejections", userRejections);
//       return userRejections < 3; // Hide offer only if this user rejected it 3+ times
//     });



//     res.status(200).json({ offers: offers, filteredOffers: filteredOffers, userRejections: userRejections });
//   } catch (error) {
//     console.log("error", error);

//     res.status(500).json({ error: error.message });
//   }
// };





// exports.acceptOffer = async (req, res) => {
//   const { offerId } = req.params;

//   try {
//     // Find the offer by its ID
//     const offer = await Offer.findById(offerId);
//     if (!offer) {
//       return res.status(404).json({ message: "Offer not found" });
//     }

//     const lastIndex = offer.statusHistory.length - 1;  // Calculate the index of the last item

//     // Update the last element of the statusHistory array
//     const updatedOffer = await Offer.findOneAndUpdate(
//       { "_id": offerId },
//       {
//         $set: {
//           [`statusHistory.${lastIndex}.status`]: "Accepted" // Target the last item using the index
//         }
//       },
//       { $new: true }
//     );

//     console.log('Offer status updated:', updatedOffer);

//     // The status remains "Rejected" for everyone
//     offer.status = "Accepted";
//     await offer.save();

//     res.status(200).json({ message: "Offer accepted", offer });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// };




// exports.rejectOffer = async (req, res) => {
//   const { offerId } = req.params;
//   const userId = req.user._id; // Get logged-in user
//   console.log("userId", userId);

//   const { buyerID, Amount } = req.body.data;
//   console.log("buyerID", buyerID);

//   try {
//     const offer = await Offer.findById(offerId);
//     if (!offer) {
//       return res.status(404).json({ message: "Offer not found" });
//     }


//     // // Ensure statusHistory exists
//     // if (!offer.statusHistory) {
//     //   offer.statusHistory = [];
//     // }

//     // // Add rejection to history only for this user
//     // offer.statusHistory.push({
//     //   sellerID: userId,
//     //   buyerID: buyerID,
//     //   status: "Rejected",
//     //   timestamp: new Date(),
//     //   Amount: Amount
//     // });

//     if (offer && offer.statusHistory.length > 0) {
//       const lastIndex = offer.statusHistory.length - 1;  // Calculate the index of the last item

//       // Update the last element of the statusHistory array
//       const updatedOffer = await Offer.findOneAndUpdate(
//         { "_id": offerId },
//         {
//           $set: {
//             [`statusHistory.${lastIndex}.status`]: "Rejected" // Target the last item using the index
//           }
//         },
//         { $new: true }
//       );

//       console.log('Offer status updated:', updatedOffer);
//       const userRejectionCount = updatedOffer.statusHistory.filter(
//         (status) => status.status === "Rejected"
//       ).length;


//       // The status remains "Rejected" for everyone
//       offer.status = "Rejected";

//       await offer.save();

//       res.status(200).json({
//         message: "Offer rejected",
//         userRejectionCount, // Tracks how many times this user rejected
//       });

//     } else {
//       console.log('No statusHistory found for this offer.');
//     }
//     console.log("offer.statusHistory", offer.statusHistory);

//     // Count how many times *this user* has rejected the offer


//   } catch (error) {
//     console.log("error.message ", error.message);

//     res.status(500).json({ error: error.message });
//   }
// };








const Offer = require("../models/offer");
const Product = require("../models/product");
const OfferNotification = require("../models/offerNotification");



exports.createOffer = async (req, res) => {
  try {
    const { productId, offerPrice } = req.body;
    const buyerId = req.user.id;

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.seller && product.seller.toString() === buyerId.toString()) {
      return res.status(400).json({ 
        message: "You cannot make an offer on your own product" 
      });
    }

    // Check if product is available for offers
    if (product.approval.status !== "Accepted") {
      return res.status(400).json({ message: "Product is not available for offers" });
    }
    if (product.approval.status === "Sold") {
      return res.status(400).json({ message: "Product is already sold" });
    }

    // Check minimum offer price (70% of listed price)
    const minOfferPrice = product.price * 0.7;
    if (offerPrice < minOfferPrice) {
      return res.status(400).json({
        message: `Offer price must be at least 70% of the product price (AED ${minOfferPrice.toFixed(2)})`,
      });
    }

    // Check offer count limit (max 3 per user per product)
    const offerCount = await Offer.countDocuments({
      product: productId,
      buyer: buyerId,
    });
    if (offerCount >= 3) {
      return res.status(400).json({ message: "You have reached the maximum limit of 3 offers for this product" });
    }

    // Create new offer
    const offer = new Offer({
      seller: product.seller,
      buyer: buyerId,
      product: productId,
      offerPrice,
      statusHistory: [{ sellerID: product.seller, buyerID: buyerId, offerPrice }],
    });

    await offer.save();

    // Update product with offer ID
    await Product.findByIdAndUpdate(productId, { $push: { offers: offer._id } });

    // Notify seller
    await new OfferNotification({
      recipient: product.seller,
      message: `New offer of AED ${offerPrice} received for product ${product.name} (Offer ID: ${offer._id})`,
      type: "OfferCreated",
      offer: offer._id,
      product: product._id,
    }).save();

    res.status(201).json({ message: "Offer created successfully", offer });
  } catch (error) {
    console.error("Error creating offer:", error);
    res.status(400).json({ message: "Failed to create offer", error: error.message });
  }
};


exports.updateOfferStatus = async (req, res) => {
  try {
    const { offerId, status } = req.body;
    const sellerId = req.user.id;

    const offer = await Offer.findById(offerId).populate("product");
    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }
    if (offer.seller.toString() !== sellerId) {
      return res.status(403).json({ message: "Not authorized to update this offer" });
    }

    offer.status = status;
    offer.statusHistory.push({
      sellerID: sellerId,
      buyerID: offer.buyer,
      status,
      offerPrice: offer.offerPrice,
    });

    await offer.save();

    // Notify buyer
    await new OfferNotification({
      recipient: offer.buyer,
      message: `Your offer of ${offer.offerPrice} for ${offer.product.name} has been ${status.toLowerCase()}`,
      type: `Offer${status}`,
      offer: offer._id,
      product: offer.product._id,
    }).save();

    res.json({ message: `Offer ${status}`, offer });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};






exports.getRemainingOfferCount = async (req, res) => {
  try {
    const { productId } = req.params;
    const buyerId = req.user.id;

    const offerCount = await Offer.countDocuments({
      product: productId,
      buyer: buyerId,
    });

    const remainingOffers = 3 - offerCount;

    res.json({ remainingOffers: remainingOffers >= 0 ? remainingOffers : 0 });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};



exports.getOffers = async (req, res) => {
  try {
    const userId = req.user.id;

    const offers = await Offer.find({
      $or: [{ buyer: userId }, { seller: userId }],
      status: { $in: ["Pending", "Accepted", "Rejected"] },
    })
      // .populate("product", "name price images size")
     .populate({
        path: "product",
        select: "name price images size",
        populate: {
          path: "size",
          select: "sizeName", // Updated to match Size model fields
        },
      })
      .populate("buyer", "name ProfileImg")
      .populate("seller", "name");

    res.json({ offers });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};






exports.acceptOffer = async (req, res) => {
  try {
    const { id } = req.params;
    const sellerId = req.user.id;

    const offer = await Offer.findById(id).populate("product");
    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }
    if (offer.seller.toString() !== sellerId) {
      return res.status(403).json({ message: "Not authorized to accept this offer" });
    }
    if (offer.status !== "Pending") {
      return res.status(400).json({ message: "Offer is not pending" });
    }

    offer.status = "Accepted";
    offer.statusHistory.push({
      sellerID: sellerId,
      buyerID: offer.buyer,
      status: "Accepted",
      offerPrice: offer.offerPrice,
    });

    await offer.save();

    await new OfferNotification({
      recipient: offer.buyer,
      message: `Your offer of ${offer.offerPrice} for ${offer.product.name} has been accepted`,
      type: "OfferAccepted",
      offer: offer._id,
      product: offer.product._id,
    }).save();

    res.json({ message: "Offer accepted", offer });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.rejectOffer = async (req, res) => {
  try {
    const { id } = req.params;
    const sellerId = req.user.id;

    const offer = await Offer.findById(id).populate("product");
    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }
    if (offer.seller.toString() !== sellerId) {
      return res.status(403).json({ message: "Not authorized to reject this offer" });
    }
    if (offer.status !== "Pending") {
      return res.status(400).json({ message: "Offer is not pending" });
    }

    offer.status = "Rejected";
    offer.statusHistory.push({
      sellerID: sellerId,
      buyerID: offer.buyer,
      status: "Rejected",
      offerPrice: offer.offerPrice,
    });

    await offer.save();

    await new OfferNotification({
      recipient: offer.buyer,
      message: `Your offer of ${offer.offerPrice} for ${offer.product.name} has been rejected`,
      type: "OfferRejected",
      offer: offer._id,
      product: offer.product._id,
    }).save();

    res.json({ message: "Offer rejected", offer });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};