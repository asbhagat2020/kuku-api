const Product = require("../models/product");

// Make an offer on a product
exports.makeOffer = async (req, res) => {
  const { productId } = req.params;
  const { userId, offerPrice } = req.body;

  try {
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    product.offers.push({ user: userId, offerPrice });
    await product.save();

    res.status(201).json({ message: "Offer made successfully", product });
  } catch (error) {
    res.status(500).json({ message: "Failed to make offer", error });
  }
};

// Respond to an offer
exports.respondToOffer = async (req, res) => {
  const { productId } = req.params;
  const { userId, offerId, response } = req.body;

  try {
    const product = await Product.findById(productId).populate("offers.user");
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const offer = product.offers.id(offerId);
    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }

    if (product.seller.toString() !== userId) {
      return res
        .status(403)
        .json({
          message: "You do not have permission to respond to this offer",
        });
    }

    if (response === "accept") {
      offer.status = "accepted";
    } else if (response === "decline") {
      offer.status = "rejected";
    } else {
      return res.status(400).json({ message: "Invalid response" });
    }

    await product.save();

    res
      .status(200)
      .json({ message: `Offer ${response}ed successfully`, offer });
  } catch (error) {
    res.status(500).json({ message: "Failed to respond to offer", error });
  }
};

// Get offer details by offer ID
exports.getOfferDetails = async (req, res) => {
  const { offerId } = req.params; // Offer ID

  try {
    // Find the product that contains the offer
    const product = await Product.findOne({ "offers._id": offerId }).populate(
      "offers.user"
    ); // Populate user details of the offer

    if (!product) {
      return res.status(404).json({ message: "Offer not found" });
    }

    // Find the specific offer in the product's offers array
    const offer = product.offers.id(offerId);
    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }

    res
      .status(200)
      .json({ message: "Offer details retrieved successfully", offer });
  } catch (error) {
    res.status(500).json({ message: "Failed to get offer details", error });
  }
};

const isDateOverlap = (start1, end1, start2, end2) => {
  return start1 <= end2 && start2 <= end1;
};

exports.bookRental = async (req, res) => {
  const { productId } = req.params;
  const { rentalStartDate, rentalEndDate } = req.body;
  const renterId = req.user._id;

  try {
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Convert dates to JavaScript Date objects for comparison
    const requestedStartDate = new Date(rentalStartDate);
    const requestedEndDate = new Date(rentalEndDate);

    // Check if the product is already rented for the requested dates
    const isRented = product.rent.some((rental) => {
      const existingStartDate = new Date(rental.rentalStartDate);
      const existingEndDate = new Date(rental.rentalEndDate);
      return isDateOverlap(
        requestedStartDate,
        requestedEndDate,
        existingStartDate,
        existingEndDate
      );
    });

    // If the dates overlap, return an error message
    if (isRented) {
      return res.status(400).json({
        message: "The product is already rented for the requested dates.",
      });
    }

    // If no overlap, create a new rental entry
    product.rent.push({
      renter: renterId,
      rentalStartDate: requestedStartDate,
      rentalEndDate: requestedEndDate,
    });

    await product.save();

    res.status(201).json({
      message: "Rental booked successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to book rental",
      error: error.message,
    });
  }
};
