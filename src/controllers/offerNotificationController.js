const OfferNotification = require("../models/offerNotification");

exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const notifications = await OfferNotification.find({ recipient: userId })
      .sort({ createdAt: -1 })
      .populate("offer product");
    res.json(notifications);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const { notificationId } = req.body;
    const notification = await OfferNotification.findById(notificationId);
    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }
    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }
    notification.read = true;
    await notification.save();
    res.json({ message: "Notification marked as read" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};



exports.markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    await OfferNotification.updateMany(
      { recipient: userId, read: false },
      { read: true }
    );
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// exports.deleteNotification = async (req, res) => {
//   try {
//     const { notificationId } = req.params;
//     const notification = await OfferNotification.findById(notificationId);
//     if (!notification) {
//       return res.status(404).json({ message: "Notification not found" });
//     }
//     if (notification.recipient.toString() !== req.user.id) {
//       return res.status(403).json({ message: "Not authorized" });
//     }
//     await notification.remove();
//     res.json({ message: "Notification deleted" });
//   } catch (error) {
//     res.status(400).json({ message: error.message });
//   }
// };



exports.deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;
    
    // Find and delete in one step, with authorization check
    const deletedNotification = await OfferNotification.findOneAndDelete({
      _id: notificationId,
      recipient: req.user.id
    });
    
    if (!deletedNotification) {
      return res.status(404).json({ message: "Notification not found or not authorized" });
    }
    
    res.json({ message: "Notification deleted" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

