import Notification from "../models/adminNotification.js";

export const getAdminNotifications = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const notifications = await Notification.find({ adminId })
      .sort({ timestamp: -1 })
      .limit(50); // Last 50 notifications
    res.status(200).json({ success: true, notifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};





export const markNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const adminId = req.admin._id;

    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, adminId },
      { read: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    res.status(200).json({ success: true, message: "Notification marked as read" });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};






