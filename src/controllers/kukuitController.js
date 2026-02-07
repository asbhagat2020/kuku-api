const mongoose = require("mongoose");
const Kukuit = require("../models/kukuit");
const PickupAddress = require("../models/pickupAddress");
const QualityCheck = require("../models/qualityCheck");
const Product = require("../models/product");
const {
  notifyRequestReceived,
  notifyApproved,
  notifyRejected,
  notifyPickupAssigned,
  notifyPickedUp,
  notifyDeliveredToWarehouse,
  notifyQualityAssigned,
  notifyQualityCompleted,
} = require("../utils/notificationService");

const createKukuit = async (req, res) => {
  try {
    if (!req.user._id) {
      return res.status(401).json({ message: "User not found, please login" });
    }

    const { numberOfItems, pickupDate, pickupTime, pickupLocation } = req.body;

    // Validation
    if (numberOfItems < 5) {
      return res.status(400).json({ message: "Minimum of 5 items required" });
    }
    if (!pickupDate || !pickupTime) {
      return res
        .status(400)
        .json({ message: "Pickup date and time are required" });
    }

    const formattedPickupDate = new Date(pickupDate);
    if (isNaN(formattedPickupDate)) {
      return res.status(400).json({ message: "Invalid pickup date format" });
    }

    // Save pickup address
    let savedPickupAddress = {};
    if (!pickupLocation.AddressId) {
      const pickupAddress = new PickupAddress({
        ...pickupLocation,
        seller: req.user._id,
      });
      savedPickupAddress = await pickupAddress.save();
    }

    // Kukuit create with DEFAULT kukuitProcessingDetails
    const kukuit = new Kukuit({
      numberOfItems,
      pickupLocation: pickupLocation.AddressId
        ? pickupLocation.AddressId
        : savedPickupAddress._id,
      seller: req.user._id,
      pickupDate: formattedPickupDate,
      pickupTime,

      // YE PART ADD KARNA HAI
      kukuitProcessingDetails: {
        customerCare: {
          date: "",
          time: "",
          confirmationStatus: "pending",
          confirmationStatusHistory: [
            {
              status: "pending",
              timestamp: new Date(),
            },
          ],
        },
        pickupDetails: {
          awbNumber: "",
          pickupStatus: "",
          pickupStatusHistory: [],
          assignedTeam: "",
        },
        qualityDetails: {
          qualityStatus: "",
          qualityStatusHistory: [],
          listingSummary: {
            totalListed: 0,
            totalGiveaway: 0,
          },
        },
        qcRejectedItemDetail: {
          trackingNumber: "",
          rejectedStatus: "",
          qcRejectedItemDetailHistory: [],
        },
      },
    });

    const savedKukuit = await kukuit.save();
    await notifyRequestReceived(req.user.email, savedKukuit._id);

    res.status(201).json({
      message: "Kukuit request created successfully",
      pickup: savedKukuit,
    });
  } catch (error) {
    console.error("Error in createKukuit:", error);
    res.status(500).json({
      message: "Failed to create Kukuit request",
      error: error.message,
    });
  }
};

const getAllKukuits = async (req, res) => {
  try {
    const kukuits = await Kukuit.find()
      .populate("pickupLocation")
      .populate("seller")
      .populate("qualityCheck")
      .populate("products");
    res.status(200).json({ pickups: kukuits });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch Kukuits",
      error: error.message,
    });
  }
};


// routes/kukuit.js
const getKukitsById = async (req, res) => {
  try {
    const kukuit = await Kukuit.findById(req.params.id)
      .populate("pickupLocation")
      .populate("seller")
      .populate("qualityCheck")
      .populate("products");
    if (!kukuit) return res.status(404).json({ message: "Kukuit not found" });
    res.status(200).json({ pickup: kukuit });
  } catch (error) {
    res.status(500).json({ message: "Error", error: error.message });
  }
};

const getKukuitBySellerId = async (req, res) => {
  try {
    const kukuits = await Kukuit.find({ seller: req.user._id })
      .populate("pickupLocation")
      .populate("seller")
      .populate("qualityCheck")
      .populate("products");
    res.status(200).json({ kukuits });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch Kukuits",
      error: error.message,
    });
  }
};

const approveKukuitRequest = async (req, res) => {
  try {
    const { pickupId } = req.params;

    const updateObj = {
      $set: {
        "kukuitProcessingDetails.customerCare.confirmationStatus": "approved",
        "kukuitProcessingDetails.customerCare.assignedTo": req.admin._id,
        "kukuitProcessingDetails.customerCare.assignedDate": new Date(),
        "kukuitProcessingDetails.customerCare.date": new Date()
          .toISOString()
          .split("T")[0],
        "kukuitProcessingDetails.customerCare.time": new Date()
          .toISOString()
          .split("T")[1]
          .split(".")[0],
        status: "approved",
      },
      $push: {
        "kukuitProcessingDetails.customerCare.confirmationStatusHistory": {
          status: "approved",
          timestamp: new Date(),
        },
        kukuitStatusHistory: {
          status: "approved",
          timestamp: new Date(),
        },
      },
    };

    const kukuit = await Kukuit.findByIdAndUpdate(pickupId, updateObj, {
      new: true,
    }).populate("seller");

    if (!kukuit) {
      return res.status(404).json({ message: "Kukuit not found" });
    }

    await notifyApproved(kukuit.seller.email, pickupId);

    res.status(200).json({
      message: "Kukuit request approved successfully",
      pickup: kukuit,
    });
  } catch (error) {
    console.error("Error in approveKukuitRequest:", error);
    res.status(500).json({
      message: "Failed to approve Kukuit request",
      error: error.message,
    });
  }
};


const rejectKukuitRequest = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason?.trim()) {
      return res.status(400).json({ message: "Rejection reason is required" });
    }

    const updateObj = {
      $set: {
        "kukuitProcessingDetails.customerCare.confirmationStatus": "rejected",
        "kukuitProcessingDetails.customerCare.assignedTo": req.admin._id,
        "kukuitProcessingDetails.customerCare.assignedDate": new Date(),
        "kukuitProcessingDetails.customerCare.date": new Date()
          .toISOString()
          .split("T")[0],
        "kukuitProcessingDetails.customerCare.time": new Date()
          .toISOString()
          .split("T")[1]
          .split(".")[0],
        "kukuitProcessingDetails.customerCare.rejectionReason": rejectionReason,
        status: "rejected",
      },
      $push: {
        "kukuitProcessingDetails.customerCare.confirmationStatusHistory": {
          status: "rejected",
          timestamp: new Date(),
        },
        kukuitStatusHistory: {
          status: "rejected",
          timestamp: new Date(),
        },
      },
    };

    const kukuit = await Kukuit.findByIdAndUpdate(pickupId, updateObj, {
      new: true,
    }).populate("seller");

    if (!kukuit) {
      return res.status(404).json({ message: "Kukuit not found" });
    }

    await notifyRejected(kukuit.seller.email, pickupId, rejectionReason);

    res.status(200).json({
      message: "Kukuit request rejected successfully",
      pickup: kukuit,
    });
  } catch (error) {
    console.error("Error in rejectKukuitRequest:", error);
    res.status(500).json({
      message: "Failed to reject Kukuit request",
      error: error.message,
    });
  }
};

const assignPickupTeam = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const { assignedTeam, agentName } = req.body;
    const kukuit = await Kukuit.findByIdAndUpdate(
      pickupId,
      {
        $push: {
          "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": {
            status: "scheduled",
            timestamp: new Date(),
          },
        },
        $set: {
          "kukuitProcessingDetails.pickupDetails.pickupStatus": "scheduled",
          "kukuitProcessingDetails.pickupDetails.assignedTeam": assignedTeam,
          "kukuitProcessingDetails.pickupDetails.agentName": agentName,
        },
        status: "pending",
      },
      { new: true }
    ).populate("seller");
    if (!kukuit) {
      return res.status(404).json({ message: "Kukuit not found" });
    }
    await notifyPickupAssigned(kukuit.seller.email, pickupId, assignedTeam);
    res.status(200).json({
      message: "Pickup team assigned successfully",
      pickup: kukuit,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to assign pickup team",
      error: error.message,
    });
  }
};

const updatePickupStatus = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const { status } = req.body; // "picked_up" or "delivered_to_warehouse"
    const validStatuses = ["picked_up", "delivered_to_warehouse"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const kukuit = await Kukuit.findByIdAndUpdate(
      pickupId,
      {
        $push: {
          "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": {
            status,
            timestamp: new Date(),
          },
        },
        $set: {
          "kukuitProcessingDetails.pickupDetails.pickupStatus": status,
        },
        status: status === "delivered_to_warehouse" ? "in_quality" : "pending",
      },
      { new: true }
    ).populate("seller");
    if (!kukuit) {
      return res.status(404).json({ message: "Kukuit not found" });
    }
    let notificationFn;
    if (status === "picked_up") {
      notificationFn = notifyPickedUp;
    } else if (status === "delivered_to_warehouse") {
      notificationFn = notifyDeliveredToWarehouse;
    }
    if (notificationFn) {
      await notificationFn(kukuit.seller.email, pickupId);
    }
    res.status(200).json({
      message: `Pickup status updated to ${status}`,
      pickup: kukuit,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to update pickup status",
      error: error.message,
    });
  }
};

const assignQualityTeam = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const kukuit = await Kukuit.findByIdAndUpdate(
      pickupId,
      {
        $push: {
          "kukuitProcessingDetails.qualityDetails.qualityStatusHistory": {
            status: "in_progress",
            timestamp: new Date(),
          },
        },
        $set: {
          "kukuitProcessingDetails.qualityDetails.qualityStatus": "in_progress",
          "kukuitProcessingDetails.qualityDetails.assignedTo": req.admin._id,
          "kukuitProcessingDetails.qualityDetails.assignedDate": new Date(),
        },
        status: "in_quality",
      },
      { new: true }
    ).populate("seller");
    if (!kukuit) {
      return res.status(404).json({ message: "Kukuit not found" });
    }
    await notifyQualityAssigned(kukuit.seller.email, pickupId);
    res.status(200).json({
      message: "Quality team assigned successfully",
      pickup: kukuit,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to assign quality team",
      error: error.message,
    });
  }
};

const addItemByTeam = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const items = Array.isArray(req.body) ? req.body : [req.body];
    const kukuit = await Kukuit.findById(pickupId).populate("seller");
    if (!kukuit) {
      return res.status(404).json({ message: "Kukuit not found" });
    }
    if (kukuit.products.length + items.length > kukuit.numberOfItems) {
      return res
        .status(400)
        .json({ message: "Cannot add more items than specified in Kukuit" });
    }
    const savedProducts = [];
    let totalListed = 0;
    let totalGiveaway = 0;
    for (const itemData of items) {
      const {
        name,
        condition,
        description,
        price,
        images,
        storageLocation,
        approvalStatus,
        rejectionReason,
        category,
        color,
        brand,
        size,
        usage,
        damages,
        openToRent,
        pricePerDay,
        productType,
      } = itemData;

      const validProductTypes = ["Kukit Purchase", "Giveaway"];
      if (!productType || !validProductTypes.includes(productType)) {
        return res.status(400).json({
          message: `Invalid productType. Must be one of: ${validProductTypes.join(
            ", "
          )}`,
        });
      }

      const validApprovalStatuses = ["Accepted", "Rejected"];
      if (!approvalStatus || !validApprovalStatuses.includes(approvalStatus)) {
        return res.status(400).json({
          message: `Invalid approvalStatus. Must be one of: ${validApprovalStatuses.join(
            ", "
          )}`,
        });
      }

      if (approvalStatus === "Accepted" && productType !== "Kukit Purchase") {
        return res.status(400).json({
          message: "Accepted products must have productType: 'Kukit Purchase'",
        });
      }
      if (approvalStatus === "Rejected" && productType !== "Giveaway") {
        return res.status(400).json({
          message: "Rejected products must have productType: 'Giveaway'",
        });
      }

      if (approvalStatus === "Rejected" && !rejectionReason) {
        return res.status(400).json({
          message: "rejectionReason is required for Rejected products",
        });
      }

      const warehouseId = kukuit.kukuitProcessingDetails?.warehouseId;
      if (!warehouseId) {
        return res
          .status(400)
          .json({ message: "Warehouse ID not found for this Kukuit" });
      }

      const productData = {
        name,
        condition,
        description,
        price,
        images,
        // storageLocation:
        //   productType === "Kukit Purchase" ? storageLocation : undefined,
        productType,
        approval: {
          status: approvalStatus,
          reason: approvalStatus === "Rejected" ? rejectionReason : null,
        },
        seller: kukuit.seller._id,
        category,
        color,
        brand,
        size,
        // usage,
        damages,
        openToRent,
        pricePerDay: openToRent === "Yes" ? pricePerDay : undefined,
        warehouse: warehouseId,
      };

      if (productType === "Kukit Purchase") {
        productData.pickupAddress = kukuit.pickupLocation;
      }

      const product = new Product(productData);
      const savedProduct = await product.save();
      kukuit.products.push(savedProduct._id);
      savedProducts.push(savedProduct);

      if (approvalStatus === "Accepted") totalListed++;
      if (approvalStatus === "Rejected") totalGiveaway++;

      const message =
        approvalStatus === "Accepted"
          ? `Listed at AED ${price}`
          : `Moved to Giveaway: ${rejectionReason}`;
    }
    await kukuit.save();

    // Update summary
    await Kukuit.findByIdAndUpdate(pickupId, {
      $inc: {
        "kukuitProcessingDetails.qualityDetails.listingSummary.totalListed":
          totalListed,
        "kukuitProcessingDetails.qualityDetails.listingSummary.totalGiveaway":
          totalGiveaway,
      },
    });

    res.status(201).json({
      message: "Products added by team successfully",
      products: savedProducts,
      pickup: kukuit,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to add products by team",
      error: error.message,
    });
  }
};

const completeQualityCheck = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const kukuit = await Kukuit.findByIdAndUpdate(
      pickupId,
      {
        $push: {
          "kukuitProcessingDetails.qualityDetails.qualityStatusHistory": {
            status: "completed",
            timestamp: new Date(),
          },
        },
        $set: {
          "kukuitProcessingDetails.qualityDetails.qualityStatus": "completed",
        },
        status: "completed",
      },
      { new: true }
    ).populate("seller");
    if (!kukuit) {
      return res.status(404).json({ message: "Kukuit not found" });
    }
    const { totalListed, totalGiveaway } =
      kukuit.kukuitProcessingDetails.qualityDetails.listingSummary;
    await notifyQualityCompleted(
      kukuit.seller.email,
      pickupId,
      totalListed,
      totalGiveaway,
      kukuit.numberOfItems
    );
    res.status(200).json({
      message: "Quality check completed successfully",
      pickup: kukuit,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to complete quality check",
      error: error.message,
    });
  }
};

const getSellerDashboard = async (req, res) => {
  try {
    const { sellerId } = req.params;
    if (sellerId !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }
    const kukuits = await Kukuit.find({ seller: sellerId })
      .populate("products")
      .populate("pickupLocation")
      .populate("qualityCheck");
    const dashboardData = kukuits.map((kukuit) => ({
      kukuitId: kukuit._id,
      numberOfItems: kukuit.numberOfItems,
      status: kukuit.status,
      customerCareStatus:
        kukuit.kukuitProcessingDetails.customerCare.confirmationStatus,
      pickupStatus: kukuit.kukuitProcessingDetails.pickupDetails.pickupStatus,
      qualityStatus:
        kukuit.kukuitProcessingDetails.qualityDetails.qualityStatus,
      totalListed:
        kukuit.kukuitProcessingDetails.qualityDetails.listingSummary
          .totalListed,
      totalGiveaway:
        kukuit.kukuitProcessingDetails.qualityDetails.listingSummary
          .totalGiveaway,
      products: kukuit.products.map((product) => ({
        productId: product._id,
        name: product.name,
        status: product.approval.status,
        productType: product.productType,
        price: product.price,
        netEarning: product.netEarning,
        rejectionReason: product.approval.reason,
        images: product.images,
        storageLocation: product.storageLocation,
        barcode: product.barcode,
      })),
      totalSold: kukuit.products.filter(
        (product) => product.approval.status === "Sold"
      ).length,
      totalEarnings: kukuit.products.reduce(
        (sum, product) => sum + (product.netEarning || 0),
        0
      ),
    }));
    res.status(200).json({
      message: "Dashboard data retrieved",
      dashboard: dashboardData,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch dashboard data",
      error: error.message,
    });
  }
};

const updateKukuit = async (req, res) => {
  try {
    const kukuit = await Kukuit.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    ).populate("seller pickupLocation");

    if (!kukuit)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });

    res.json({ success: true, kukuit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createKukuit,
  getAllKukuits,
  getKukitsById,
  getKukuitBySellerId,
  approveKukuitRequest,
  rejectKukuitRequest,
  assignPickupTeam,
  updatePickupStatus,
  assignQualityTeam,
  addItemByTeam,
  completeQualityCheck,
  getSellerDashboard,
  updateKukuit,
};
