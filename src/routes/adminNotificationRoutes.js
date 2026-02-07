// src/routes/adminNotification.js

const express = require("express");
const { getAdminNotifications, markNotificationAsRead } = require("../controllers/adminNotificationController");
const { adminauth } = require("../middlewares/adminAuth");

const router = express.Router();

router.get("/getnotify", adminauth, getAdminNotifications);
router.patch("/mark-read/:notifyId", adminauth, markNotificationAsRead);


module.exports = router;