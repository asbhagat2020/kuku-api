// controllers/invoiceController.js
const Invoice = require("../models/invoice");

exports.getInvoice = async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const data = await Invoice.findById(invoiceId).populate("order");
    if (!data) {
      return res.status(400).json({ message: "No Invoice Found." });
    }
    return res.status(200).json({ message: "Invoice retrieved successfully.", data });
  } catch (error) {
    console.error("Error fetching invoice:", error);
    return res.status(500).json({ message: "Internal Server Error." });
  }
};