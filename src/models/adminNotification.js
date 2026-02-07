const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Admin",
    required: true,
  },
  title: { type: String, required: true },
  body: { type: String, required: true },
  awbNumber: { type: String },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
  kukuitId: { type: mongoose.Schema.Types.ObjectId, ref: "Kukuit" },
  giveawayId: { type: mongoose.Schema.Types.ObjectId, ref: "Giveaway" },
  image: { type: String },
  timestamp: { type: Date, default: Date.now },
  read: { type: Boolean, default: false },
});

module.exports = mongoose.model("AdminNotification", notificationSchema);
