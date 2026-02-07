// src/routes/invoiceRoutes.js
const express = require("express");
const { getInvoice } = require("../controllers/invoiceController");

const router = express.Router();

router.get("/:invoiceId", getInvoice); // GET request, not POST

module.exports = router;