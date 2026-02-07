const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const { auth } = require("../middlewares/auth");
const { adminauth } = require("../middlewares/adminAuth");

// User notification routes
router.get("/", auth, notificationController.getUserNotifications);
router.patch("/:notificationId/read", auth, notificationController.markAsRead);
router.patch("/mark-all-read", auth, notificationController.markAllAsRead);
router.delete("/:notificationId", auth, notificationController.deleteNotification);
router.get("/stats", auth, notificationController.getNotificationStats);


// Admin notification routes
router.get("/admin/notifications", adminauth, notificationController.getAllNotifications);

module.exports = router;