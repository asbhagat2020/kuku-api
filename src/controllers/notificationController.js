const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const User = require("../models/user");
const Product = require("../models/product");

// Create a new notification
exports.createNotification = async (notificationData) => {
  try {
    const notification = new Notification(notificationData);
    await notification.save();
    
    // Populate the notification before returning
    const populatedNotification = await Notification.findById(notification._id)
      .populate("recipient", "name email avatar")
      .populate("data.product", "name images")
      .populate("createdBy", "name");
    
    return populatedNotification;
  } catch (error) {
    console.error("Error creating notification:", error);
    throw error;
  }
};


exports.createProductApprovalNotification = async (productId, status, reason, adminId) => {
  try {
    const product = await Product.findById(productId).populate("seller", "name email");

    if (!product) {
      throw new Error("Product not found");
    }

    const isApproved = status === "Accepted";
    const isRejected = status === "Rejected";
    const isPending = status === "Pending";

    let notificationType = null;
    let title = "";
    let message = "";
    const data = {
      product: productId,
      productName: product.name,
      productImage: product.images[0] || null,
      approvalReason: null,
      rejectionReason: null,
      pendingReason: null
    };

    if (isApproved) {
      notificationType = "PRODUCT_APPROVED";
      title = "Product Approved";
      message = `Great news! Your product "${product.name}" has been approved and is now live on the marketplace.`;
      data.approvalReason = reason || null;
    } else if (isRejected) {
      notificationType = "PRODUCT_REJECTED";
      title = "Product Rejected";
      message = `Your product "${product.name}" has been rejected.${reason ? ` Reason: ${reason}` : " Please review and resubmit."}`;
      data.rejectionReason = reason || null;
    } else if (isPending) {
      notificationType = "PRODUCT_PENDING";
      title = "Product Pending Review";
      message = `Your product "${product.name}" is currently under review.${reason ? ` Reason: ${reason}` : ""}`;
      data.pendingReason = reason || null;
    } else {
      throw new Error("Invalid approval status");
    }

    const notificationData = {
      recipient: product.seller._id,
      type: notificationType,
      title,
      message,
      data,
      createdBy: adminId
    };

    return await exports.createNotification(notificationData);
  } catch (error) {
    console.error("Error creating product approval notification:", error);
    throw error;
  }
};


// Get all notifications for a user
exports.getUserNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 20, status, type } = req.query;

    const query = { recipient: userId };
    
    if (status) {
      query.status = status.toUpperCase();
    }
    
    if (type) {
      query.type = type.toUpperCase();
    }

    const notifications = await Notification.find(query)
      .populate("recipient", "name email avatar")
      .populate("data.product", "name images")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const totalNotifications = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({ 
      recipient: userId, 
      status: "UNREAD" 
    });

    res.status(200).json({
      success: true,
      data: {
        notifications,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalNotifications / limit),
          totalItems: totalNotifications,
          hasMore: page * limit < totalNotifications
        },
        unreadCount
      }
    });
  } catch (error) {
    console.error("Error fetching user notifications:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
      error: error.message
    });
  }
};



// Mark notification as read
exports.markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { 
        status: "READ",
        readAt: new Date()
      },
      { new: true }
    ).populate("recipient", "name email avatar")
     .populate("data.product", "name images")
     .populate("createdBy", "name");

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: notification
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark notification as read",
      error: error.message
    });
  }
};

// Mark all notifications as read
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user._id;

    await Notification.updateMany(
      { recipient: userId, status: "UNREAD" },
      { 
        status: "READ",
        readAt: new Date()
      }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read"
    });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark all notifications as read",
      error: error.message
    });
  }
};

// Delete notification
exports.deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      recipient: userId
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting notification:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete notification",
      error: error.message
    });
  }
};

// Get notification statistics
exports.getNotificationStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const stats = await Notification.aggregate([
      { $match: { recipient: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          unread: {
            $sum: { $cond: [{ $eq: ["$status", "UNREAD"] }, 1, 0] }
          },
          read: {
            $sum: { $cond: [{ $eq: ["$status", "READ"] }, 1, 0] }
          },
          high_priority: {
            $sum: { $cond: [{ $in: ["$priority", ["HIGH", "URGENT"]] }, 1, 0] }
          }
        }
      }
    ]);

    const typeStats = await Notification.aggregate([
      { $match: { recipient: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: "$type",
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        overall: stats[0] || { total: 0, unread: 0, read: 0, high_priority: 0 },
        byType: typeStats
      }
    });
  } catch (error) {
    console.error("Error fetching notification stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch notification statistics",
      error: error.message
    });
  }
};

// Admin: Get all notifications
exports.getAllNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 50, type, status, recipient } = req.query;

    const query = {};
    
    if (type) query.type = type.toUpperCase();
    if (status) query.status = status.toUpperCase();
    if (recipient) query.recipient = recipient;

    const notifications = await Notification.find(query)
      .populate("recipient", "name email avatar")
      .populate("data.product", "name images")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const totalNotifications = await Notification.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        notifications,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalNotifications / limit),
          totalItems: totalNotifications,
          hasMore: page * limit < totalNotifications
        }
      }
    });
  } catch (error) {
    console.error("Error fetching all notifications:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
      error: error.message
    });
  }
};

// Clean up expired notifications
exports.cleanupExpiredNotifications = async () => {
  try {
    const result = await Notification.deleteMany({
      expiresAt: { $lt: new Date() }
    });
    
    console.log(`Cleaned up ${result.deletedCount} expired notifications`);
    return result;
  } catch (error) {
    console.error("Error cleaning up expired notifications:", error);
    throw error;
  }
};
