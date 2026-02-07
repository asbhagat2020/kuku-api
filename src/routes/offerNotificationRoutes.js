const express = require("express");
const router = express.Router();
const { getNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification } = require("../controllers/offerNotificationController");
const { auth } = require("../middlewares/auth");

router.get("/", auth, getNotifications);
router.post("/read", auth, markNotificationRead);
router.patch("/mark-all-read", auth, markAllNotificationsRead);
router.delete("/:notificationId", auth, deleteNotification);

module.exports = router;