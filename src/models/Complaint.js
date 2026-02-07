

const mongoose = require("mongoose");

const ReplySchema = new mongoose.Schema({
  sender: { type: String, enum: ["user", "admin"], required: true },
  message: { type: String, required: true },
  sentAt: { type: Date, default: Date.now },
});

const ComplaintSchema = new mongoose.Schema({
  userEmail: { type: String, required: true },
  messages: [ReplySchema],
  status: {
    type: String,
    enum: ["pending", "completed"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ComplaintSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports =
  mongoose.models.Complaint || mongoose.model("Complaint", ComplaintSchema);