



// pickupController.js
const PickupAddress = require("../models/pickupAddress");
const mongoose = require("mongoose");

// Helper function to determine if the request is from admin or user
const getRequestContext = (req) => {
  const isAdmin = !!req.admin;
  const user = isAdmin ? req.admin : req.user;
  const userType = isAdmin ? 'admin' : 'seller';
  const userId = user._id;

  return { isAdmin, user, userType, userId };
};

// Get all pickup addresses for the authenticated user/admin
exports.getPickupAddresses = async (req, res) => {
  try {
    const { userType, userId } = getRequestContext(req);

    const query = { [userType]: userId };
    const addresses = await PickupAddress.find(query);

    console.log(`Fetched ${userType} addresses:`, addresses);
    res.status(200).json({ addresses });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching pickup addresses",
      error: error.message,
    });
  }
};




exports.getPickupAddressesBySeller = async (req, res) => {
  try {
    const { sellerId } = req.params;
    console.log("Seller ID from params:", sellerId);

    if (!sellerId) {
      return res.status(400).json({
        message: "Seller ID is required",
      });
    }

    const addresses = await PickupAddress.find({ seller: sellerId });
    console.log(`Fetched pickup addresses for sellerId ${sellerId}:`, addresses);

    res.status(200).json({ 
      success: true,
      addresses: addresses || [] 
    });

  } catch (error) {
    console.error("Error fetching pickup addresses by sellerId:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching pickup addresses",
      error: error.message
    });
  }
};

exports.createNewPickupAddress = async (req, res) => {
  try {
    const { isAdmin, userType, userId } = getRequestContext(req);
    const { isDefault } = req.body;

    // Create address object with appropriate owner field
    const addressData = {
      ...req.body,
      [userType]: userId,
    };

    // If it's an admin request, explicitly set seller to undefined and vice versa
    if (isAdmin) {
      addressData.seller = undefined;
    } else {
      addressData.admin = undefined;
    }

    const newAddress = new PickupAddress(addressData);

    if (isDefault) {
      // Update any existing default addresses for this user
      await PickupAddress.updateMany(
        { [userType]: userId, isDefault: true },
        { $set: { isDefault: false } }
      );
    }

    const savedAddress = await newAddress.save();
    res
      .status(201)
      .json({
        message: `${isAdmin ? 'Admin' : 'User'} address created successfully`,
        address: savedAddress
      });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error creating address", error: error.message });
  }
};


exports.editPickupAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const { userType, userId } = getRequestContext(req);
    const {
      name,
      mob_no_country_code,
      mobile_number,
      house_no,
      building_name,
      area,
      landmark,
      city,
      country,
      email,
      address_type,
      isDefault,
      alt_ph_country_code,
      alternate_phone,
      seller,
    } = req.body;

    // Validate required fields
    if (
      !name ||
      !mob_no_country_code ||
      !mobile_number ||
      !house_no ||
      !building_name ||
      !area ||
      // !landmark ||
      !city ||
      !seller
    ) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // If this address is marked as default, unset any previous default address
    if (isDefault) {
      await PickupAddress.updateMany(
        { [userType]: userId, isDefault: true },
        { $set: { isDefault: false } }
      );
    }

    // Fetch existing address
    const existingAddress = await PickupAddress.findOne({
      _id: addressId,
      [userType]: userId,
    }).exec();

    if (!existingAddress) {
      return res.status(404).json({ message: "Pickup address not found or not authorized" });
    }

    // Update address with schema-compliant fields
    const updatedAddress = await PickupAddress.findOneAndUpdate(
      { _id: addressId, [userType]: userId },
      {
        name: name || existingAddress.name,
        mob_no_country_code: mob_no_country_code || existingAddress.mob_no_country_code,
        mobile_number: mobile_number || existingAddress.mobile_number,
        alt_ph_country_code: alt_ph_country_code || existingAddress.alt_ph_country_code,
        alternate_phone: alternate_phone || existingAddress.alternate_phone,
        house_no: house_no || existingAddress.house_no,
        building_name: building_name || existingAddress.building_name,
        area: area || existingAddress.area,
        landmark: landmark || existingAddress.landmark,
        city: city || existingAddress.city,
        country: country || existingAddress.country,
        address_type: address_type || existingAddress.address_type,
        email: email || existingAddress.email,
        seller: seller || existingAddress.seller,
        isDefault: isDefault !== undefined ? isDefault : existingAddress.isDefault,
      },
      { new: true, runValidators: true }
    );

    console.log("updatedAddress:", updatedAddress);

    if (!updatedAddress) {
      return res.status(404).json({ message: "Pickup address not found or not authorized" });
    }

    res.status(200).json({
      message: "Pickup address updated successfully",
      address: updatedAddress,
    });
  } catch (error) {
    console.error("Error updating pickup address:", error);
    res.status(500).json({ message: "Error updating pickup address", error: error.message });
  }
};

exports.editPickupAddressByUser = async (req, res) => {
  try {
    const { addressId } = req.params;
    const { userType, userId } = getRequestContext(req);
    const {
      name, // Changed from addressName
      mobile_number, // Changed from phoneNumber
      mob_no_country_code, // Added to accept country code directly
      house_no, // Changed from apartmentDetails
      building_name, // Changed from apartmentName
      area,
      landmark,
      city,
      country,
      email,
      address_type,
      isDefault,
      alternate_phone,
      alt_ph_country_code, // Added to accept alternate phone country code
      seller,
    } = req.body;

    // Validate required fields
    if (!name || !mobile_number || !mob_no_country_code || !house_no || !building_name || !area || !city || !seller) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // If this address is marked as default, unset any previous default address
    if (isDefault) {
      await PickupAddress.updateMany(
        { [userType]: userId, isDefault: true },
        { $set: { isDefault: false } }
      );
    }

    // Fetch existing address
    const existingAddress = await PickupAddress.findOne({
      _id: addressId,
      [userType]: userId,
    }).exec();

    if (!existingAddress) {
      return res.status(404).json({ message: "Pickup address not found or not authorized" });
    }

    // Update address with schema-compliant fields
    const updatedAddress = await PickupAddress.findOneAndUpdate(
      { _id: addressId, [userType]: userId },
      {
        name: name || existingAddress.name,
        mob_no_country_code: mob_no_country_code || existingAddress.mob_no_country_code,
        mobile_number: mobile_number || existingAddress.mobile_number,
        alt_ph_country_code: alt_ph_country_code || existingAddress.alt_ph_country_code,
        alternate_phone: alternate_phone || existingAddress.alternate_phone,
        house_no: house_no || existingAddress.house_no,
        building_name: building_name || existingAddress.building_name,
        area: area || existingAddress.area,
        landmark: landmark || existingAddress.landmark,
        city: city || existingAddress.city,
        country: country || existingAddress.country,
        address_type: address_type || existingAddress.address_type,
        email: email || existingAddress.email,
        seller: seller || existingAddress.seller,
        isDefault: isDefault !== undefined ? isDefault : existingAddress.isDefault,
      },
      { new: true }
    );

    console.log("updatedAddress:", updatedAddress);

    if (!updatedAddress) {
      return res.status(404).json({ message: "Pickup address not found or not authorized" });
    }

    res.status(200).json({
      message: "Pickup address updated successfully",
      address: updatedAddress,
    });
  } catch (error) {
    console.error("Error updating pickup address:", error);
    res.status(500).json({ message: "Error updating pickup address", error: error.message });
  }
};

// Delete a pickup address
exports.deletePickupAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const { userType, userId } = getRequestContext(req);

    const deletedAddress = await PickupAddress.findOneAndDelete({
      _id: addressId,
      [userType]: userId,
    });

    if (!deletedAddress) {
      return res
        .status(404)
        .json({ message: "Pickup address not found or not authorized" });
    }

    // Get all remaining addresses for this user
    const allAddresses = await PickupAddress.find({ [userType]: userId });

    res.status(200).json({
      message: "Pickup address deleted successfully",
      addresses: allAddresses,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error deleting pickup address", error: error.message });
  }
};

// Set a pickup address as the default
exports.setDefaultPickupAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const { userType, userId } = getRequestContext(req);

    // First, unset any existing default address
    await PickupAddress.updateMany(
      { [userType]: userId, isDefault: true },
      { $set: { isDefault: false } }
    );

    // Then set the new default address
    const updatedAddress = await PickupAddress.findOneAndUpdate(
      { _id: addressId, [userType]: userId },
      { isDefault: true },
      { new: true }
    );

    if (!updatedAddress) {
      return res
        .status(404)
        .json({ message: "Pickup address not found or not authorized" });
    }

    // Get all addresses to return
    const allAddresses = await PickupAddress.find({ [userType]: userId });

    res.status(200).json({
      message: "Default pickup address set successfully",
      addresses: allAddresses,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error setting default pickup address",
      error: error.message,
    });
  }
};

// ADMIN-ONLY FUNCTIONS

// Get all seller pickup addresses (admin only)
exports.getAllSellerPickupAddresses = async (req, res) => {
  try {
    // Check if user is admin
    if (!req.admin) {
      return res.status(403).json({ message: "Admin privileges required" });
    }

    const addresses = await PickupAddress.find({
      seller: { $exists: true, $ne: null }
    }).populate('seller', 'name email');

    res.status(200).json({ addresses });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching seller pickup addresses",
      error: error.message,
    });
  }
};

// Get pickup addresses for a specific seller (admin only)
exports.getSellerPickupAddresses = async (req, res) => {
  try {
    // Check if user is admin
    if (!req.admin) {
      return res.status(403).json({ message: "Admin privileges required" });
    }

    const { sellerId } = req.params;

    const addresses = await PickupAddress.find({ seller: sellerId })
      .populate('seller', 'name email');

    res.status(200).json({ addresses });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching seller pickup addresses",
      error: error.message,
    });
  }
};

// Assign pickup address to a seller (admin only)
exports.assignPickupAddressToSeller = async (req, res) => {
  try {
    // Check if user is admin
    if (!req.admin) {
      return res.status(403).json({ message: "Admin privileges required" });
    }

    const { addressId } = req.params;
    const { sellerId } = req.body;

    const sellerObjectId = new mongoose.Types.ObjectId(sellerId);

    const existingAddress = await PickupAddress.findOne({ _id: addressId });

    if (!existingAddress) {
      return res.status(404).json({ message: "Pickup address not found" });
    }

    const updatedAddress = await PickupAddress.findOneAndUpdate(
      { _id: addressId },
      { seller: sellerObjectId, admin: null },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      message: "Pickup address assigned to seller successfully",
      address: updatedAddress,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error assigning pickup address to seller",
      error: error.message,
    });
  }
};