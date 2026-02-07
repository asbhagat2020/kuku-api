




const Giveaway = require("../models/Giveaway");
const PickupAddress = require("../models/pickupAddress");
const User = require("../models/user");
const { auth, adminauth } = require("../middlewares/auth");
const { notifyGiveawayCreated, notifyRejectedGiveAway, notifyApprovedGiveAway } = require("../utils/notificationService");





exports.createGiveaway = async (req, res) => {
  try {
    const { pickupAddress, pickupTime, numberOfItems, items, category } = req.body;
    const userId = req.user._id; // Get user ID from auth middleware

    // ✅ Validate required fields
    if (!pickupAddress) {
      return res.status(400).json({ success: false, message: "pickupAddress is required" });
    }
    if (!pickupTime) {
      return res.status(400).json({ success: false, message: "pickupTime is required" });
    }
    if (!numberOfItems || numberOfItems < 10) {
      return res.status(400).json({ success: false, message: "numberOfItems must be at least 10" });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "At least one item is required" });
    }

    // ✅ Validate pickupTime against allowed values
    const validPickupTimes = ["morning", "afternoon", "evening"];
    if (!validPickupTimes.includes(pickupTime)) {
      return res.status(400).json({
        success: false,
        message: "pickupTime must be one of: morning, afternoon, evening",
      });
    }

    // ✅ Validate category if provided
    if (category && !["Reusable", "Repurposeable", "Recyclable", ""].includes(category)) {
      return res.status(400).json({
        success: false,
        message: "category must be one of: Reusable, Repurposeable, Recyclable, or empty",
      });
    }

    // ✅ Generate a unique request ID
    const requestId = `GW${Math.floor(10000 + Math.random() * 90000)}`;

    let addressId;
    // ✅ Handle pickupAddress: either an existing address ID or a new address object
    if (typeof pickupAddress === "string") {
      const existingAddress = await PickupAddress.findById(pickupAddress);
      if (!existingAddress) {
        return res.status(400).json({ success: false, message: "Invalid address ID" });
      }
      if (existingAddress.seller.toString() !== userId.toString() && !existingAddress.assignedTo) {
        return res.status(403).json({ success: false, message: "You are not authorized to use this address" });
      }
      addressId = pickupAddress;
    } else if (typeof pickupAddress === "object" && pickupAddress !== null) {
      const requiredFields = [
        "name", "mob_no_country_code", "mobile_number",
        "house_no", "building_name", "area",
        "city", "address_type", "country"
      ];
      for (const field of requiredFields) {
        if (!pickupAddress[field] || (typeof pickupAddress[field] === "string" && !pickupAddress[field].trim())) {
          return res.status(400).json({ success: false, message: `${field} is required for new address` });
        }
      }

      const validCities = [
        "Abu Dhabi", "Ajman", "Al Ain", "Dubai",
        "Fujairah", "Ras Al Khaimah", "Sharjah", "Umm Al Quwain",
      ];
      if (!validCities.includes(pickupAddress.city)) {
        return res.status(400).json({ success: false, message: "Invalid city" });
      }

      if (!["Normal", "Western"].includes(pickupAddress.address_type)) {
        return res.status(400).json({ success: false, message: "address_type must be Normal or Western" });
      }

      const newAddress = new PickupAddress({
        ...pickupAddress,
        seller: userId,
        assignedTo: null, // Fixed: was 'admin'
        isDefault: pickupAddress.isDefault || false,
      });
      await newAddress.save();
      addressId = newAddress._id;
    } else {
      return res.status(400).json({ success: false, message: "pickupAddress must be a valid address ID or address object" });
    }

    // ✅ Create new Giveaway with required fields
    const newGiveaway = new Giveaway({
      requestId,
      pickupLocation: addressId, // Fixed: renamed from 'pickupAddress' to 'pickupLocation'
      pickupTime,
      pickupDate: new Date(), // Fixed: added required pickupDate (default to current date)
      numberOfItems,
      items,
      category: category || "",
      seller: userId, // Fixed: map 'userId' to 'seller'
    });

    await newGiveaway.save();

    // ✅ Send email notification to user
    const user = await User.findById(userId).select("email");
    if (user && user.email) {
      await notifyGiveawayCreated(user.email, requestId, pickupTime, numberOfItems);
    }

    res.status(201).json({ success: true, id: newGiveaway._id, requestId });
  } catch (error) {
    console.error("Create Giveaway Error:", error); // Added logging for debugging
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};





exports.getAllGiveaways = async (req, res) => {
  try {
    const giveaways = await Giveaway.find()
      .populate("seller", "name email phone") // Fixed: `seller` instead of `userId`; populate name, email, phone
      .populate("pickupLocation", "name mob_no_country_code mobile_number house_no building_name area landmark city address_type email country"); // Fixed: `pickupLocation` (schema field), not `pickupAddress`
    res.status(200).json({ success: true, data: giveaways });
  } catch (error) {
    console.error("Get Giveaways Error:", error); // Added logging
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};



exports.approveGiveawayRequest = async (req, res) => {
  try {
    const { giveawayId } = req.params;

    const updateObj = {
      $set: {
        "giveawayProcessingDetails.customerCare.confirmationStatus": "approved",
        "giveawayProcessingDetails.customerCare.assignedTo": req.admin._id,
        "giveawayProcessingDetails.customerCare.assignedDate": new Date(),
        "giveawayProcessingDetails.customerCare.date": new Date()
          .toISOString()
          .split("T")[0],
        "giveawayProcessingDetails.customerCare.time": new Date()
          .toISOString()
          .split("T")[1]
          .split(".")[0],
        status: "approved",
      },
      $push: {
        "giveawayProcessingDetails.customerCare.confirmationStatusHistory": {
          status: "approved",
          timestamp: new Date(),
        },
        giveawayStatusHistory: {
          status: "approved",
          timestamp: new Date(),
        },
      },
    };

    const giveaway = await Giveaway.findByIdAndUpdate(giveawayId, updateObj, {
      new: true,
    }).populate("seller");

    if (!giveaway) {
      return res.status(404).json({ message: "Giveaway not found" });
    }

    await notifyApprovedGiveAway(giveaway.seller.email, giveawayId, "Giveaway");

    res.status(200).json({
      success: true,
      message: "Giveaway request approved successfully",
      giveaway,
    });
  } catch (error) {
    console.error("Error in approveGiveawayRequest:", error);
    res.status(500).json({
      success: false,
      message: "Failed to approve Giveaway request",
      error: error.message,
    });
  }
};

// REJECT GIVEAWAY REQUEST
exports.rejectGiveawayRequest = async (req, res) => {
  try {
    const { giveawayId } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason?.trim()) {
      return res.status(400).json({ message: "Rejection reason is required" });
    }

    const updateObj = {
      $set: {
        "giveawayProcessingDetails.customerCare.confirmationStatus": "rejected",
        "giveawayProcessingDetails.customerCare.assignedTo": req.admin._id,
        "giveawayProcessingDetails.customerCare.assignedDate": new Date(),
        "giveawayProcessingDetails.customerCare.date": new Date()
          .toISOString()
          .split("T")[0],
        "giveawayProcessingDetails.customerCare.time": new Date()
          .toISOString()
          .split("T")[1]
          .split(".")[0],
        "giveawayProcessingDetails.customerCare.rejectionReason": rejectionReason,
        status: "rejected",
      },
      $push: {
        "giveawayProcessingDetails.customerCare.confirmationStatusHistory": {
          status: "rejected",
          timestamp: new Date(),
        },
        giveawayStatusHistory: {
          status: "rejected",
          timestamp: new Date(),
        },
      },
    };

    const giveaway = await Giveaway.findByIdAndUpdate(giveawayId, updateObj, {
      new: true,
    }).populate("seller");

    if (!giveaway) {
      return res.status(404).json({ message: "Giveaway not found" });
    }

    await notifyRejectedGiveAway(giveaway.seller.email, giveawayId, rejectionReason, "Giveaway");

    res.status(200).json({
      success: true,
      message: "Giveaway request rejected successfully",
      giveaway,
    });
  } catch (error) {
    console.error("Error in rejectGiveawayRequest:", error);
    res.status(500).json({
      success: false,
      message: "Failed to reject Giveaway request",
      error: error.message,
    });
  }
};

// Get a single giveaway by ID (GET)
exports.getGiveawayById = async (req, res) => {
  try {
    const giveaway = await Giveaway.findById(req.params.id)
      .populate("userId", "firstName lastName email")
      .populate("pickupAddress", "name mob_no_country_code mobile_number alt_ph_country_code alternate_phone house_no building_name area landmark city address_type email country");
    if (!giveaway) {
      return res.status(404).json({ success: false, message: "Giveaway not found" });
    }
    res.status(200).json({ success: true, data: giveaway });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.getGiveraysById = async (req, res) => {
  try {
    const giveaway = await Giveaway.findById(req.params.id)
      .populate("seller", "name email phone")  // Correct: 'seller'
      .populate("pickupLocation", "name mob_no_country_code mobile_number house_no building_name area landmark city address_type email country");
    if (!giveaway) return res.status(404).json({ message: "Not found" });
    res.json({ giveaway });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


exports.updateGiveaway = async (req, res) => {
  try {
    const { pickupAddress, pickupTime, numberOfItems, items, category, status, pickupTag } = req.body;

    // Check if admin is authenticated
    if (!req.admin) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    // Validate inputs
    if (pickupAddress) {
      let addressId;
      if (typeof pickupAddress === "string") {
        const existingAddress = await PickupAddress.findById(pickupAddress);
        if (!existingAddress) {
          return res.status(400).json({
            success: false,
            message: "Invalid address ID",
          });
        }
        // Skip user authorization check for admins
        addressId = pickupAddress;
      } else if (typeof pickupAddress === "object" && pickupAddress !== null) {
        const requiredFields = [
          "name",
          "mob_no_country_code",
          "mobile_number",
          "house_no",
          "building_name",
          "area",
          "landmark",
          "city",
          "address_type",
          "country",
        ];
        for (const field of requiredFields) {
          if (!pickupAddress[field] || (typeof pickupAddress[field] === "string" && !pickupAddress[field].trim())) {
            return res.status(400).json({
              success: false,
              message: `${field} is required for new address`,
            });
          }
        }
        const validCities = [
          "Abu Dhabi",
          "Ajman",
          "Al-Ain",
          "Dubai",
          "Fujairah",
          "Ras Al Khaimah",
          "Sharjah",
          "Umm Al-Quwain",
        ];
        if (!validCities.includes(pickupAddress.city)) {
          return res.status(400).json({
            success: false,
            message: "Invalid city",
          });
        }
        if (!["Normal", "Western"].includes(pickupAddress.address_type)) {
          return res.status(400).json({
            success: false,
            message: "address_type must be Normal or Western",
          });
        }
        const newAddress = new PickupAddress({
          ...pickupAddress,
          seller: req.admin._id, // Use admin ID
          admin: req.admin._id, // Set admin field
          isDefault: pickupAddress.isDefault || false,
        });
        await newAddress.save();
        addressId = newAddress._id;
      } else {
        return res.status(400).json({
          success: false,
          message: "pickupAddress must be a valid address ID or address object",
        });
      }
      req.body.pickupAddress = addressId;
    }

    if (pickupTime) {
      const validPickupTimes = ["morning", "afternoon", "evening"];
      if (!validPickupTimes.includes(pickupTime)) {
        return res.status(400).json({
          success: false,
          message: "pickupTime must be one of: morning, afternoon, evening",
        });
      }
    }

    if (numberOfItems && numberOfItems < 10) {
      return res.status(400).json({
        success: false,
        message: "numberOfItems must be at least 10",
      });
    }

    if (items && (!Array.isArray(items) || items.length === 0)) {
      return res.status(400).json({
        success: false,
        message: "At least one item is required",
      });
    }

    if (category && !["Reusable", "Repurposeable", "Recyclable", ""].includes(category)) {
      return res.status(400).json({
        success: false,
        message: "category must be one of: Reusable, Repurposeable, Recyclable, or empty",
      });
    }

    if (status && !["Pending", "Collected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "status must be one of: Pending, Collected",
      });
    }

    const giveaway = await Giveaway.findByIdAndUpdate(
      req.params.id,
      { pickupAddress, pickupTime, numberOfItems, items, category, status, pickupTag },
      { new: true, runValidators: true }
    ).populate(
      "pickupAddress",
      "name mob_no_country_code mobile_number alt_ph_country_code alternate_phone house_no building_name area landmark city address_type email country"
    );

    if (!giveaway) {
      return res.status(404).json({ success: false, message: "Giveaway not found" });
    }

    res.status(200).json({ success: true, data: giveaway });
  } catch (error) {
    console.error("Error updating giveaway:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.deleteGiveaway = async (req, res) => {
  try {
    if (!req.admin) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const giveaway = await Giveaway.findById(req.params.id);
    if (!giveaway) {
      return res.status(404).json({ success: false, message: "Giveaway not found" });
    }

    await Giveaway.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Giveaway deleted successfully" });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};
