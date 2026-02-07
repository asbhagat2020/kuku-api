
// src/routes/firebaseNotificationRoutes.js

const express = require("express");
const { sendOrderStatusNotification } = require("../controllers/firebaseNotificationController");

const router = express.Router();

router.post("/send", sendOrderStatusNotification);

module.exports = router;

