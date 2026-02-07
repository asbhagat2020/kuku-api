const Listing = require("../models/Listing"); // Assuming the Listing model is in the models folder
const Product = require("../models/product"); // Assuming the Product model is in the models folder

module.exports = {

  // Approve a product
  approveProduct: async (req, res) => {
    try {
      const { productId } = req.params;
      console.log(productId);

      // Find the product
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      // Update the approval status
      product.approval.status = "Accepted";
      product.approval.reason = "";
      product.approval.updatedAt = Date.now();
      await product.save();

      // Optionally, find and delete the corresponding listing
      const listing = await Listing.findOne({ product: productId });
      if (listing) {
        await Listing.findByIdAndDelete(listing._id);
      }

      res.status(200).json({ message: "Product approved", product });
    } catch (error) {
      res.status(500).json({ message: "Failed to approve product", error });
    }
  },

  // Reject a product
  rejectProduct: async (req, res) => {
    try {
      const { productId } = req.params;
      const { reason } = req.body;

      // Find the product
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      // Update the approval status
      product.approval.status = "Rejected";
      product.approval.reason = reason || "";
      product.approval.updatedAt = Date.now();
      await product.save();

      // Optionally, find and delete the corresponding listing
      const listing = await Listing.findOne({ product: productId });
      if (listing) {
        await Listing.findByIdAndDelete(listing._id);
      }

      res.status(200).json({ message: "Product rejected", product });
    } catch (error) {
      res.status(500).json({ message: "Failed to reject product", error });
    }
  },

  // Get all listings
  getAllListings: async (req, res) => {
    try {
      const listings = await Listing.find()
        .populate("product")
        .populate("seller", "email"); // Populate only the email field of the seller
      const productsWithSellerEmail = listings.map(listing => ({
        ...listing.product.toObject(),
        userEmail: listing.seller ? listing.seller.email : 'N/A',
        listingId: listing._id // Include listingId for reference
      }));
      res.status(200).json({ products: productsWithSellerEmail });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch listings", error });
    }
  },

  // Get a single listing by ID
  getListingById: async (req, res) => {
    try {
      const { listingId } = req.params;
      const listing = await Listing.findById(listingId)
        .populate("product")
        .populate("seller", "email"); // Populate only the email field of the seller
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      const productWithSellerEmail = {
        ...listing.product.toObject(),
        userEmail: listing.seller ? listing.seller.email : 'N/A',
        listingId: listing._id // Include listingId for reference
      };
      res.status(200).json({ product: productWithSellerEmail });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch listing", error });
    }
  },

};