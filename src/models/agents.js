const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  orderId: { type: String, required: true },
  barcode: { type: String, required: true },
  sellerId: String,
  pickupAddress: String,
  buyerAddress: String,
  trackingCode: String,
  qcStatus: { 
    type: String, 
    enum: ['pending', 'passed', 'failed'], 
    default: 'pending' 
  },
  deliveryStatus: {
    type: String,
    enum: ['pending', 'in_transit', 'delivered', 'failed'],
    default: 'pending'
  },
  scheduledTime: Date,
  estimatedDelivery: Date
});

const agentSchema = new mongoose.Schema({
  agentId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['Pickup', 'Delivery'], 
    required: true 
  },
  status: {
    type: String,
    enum: ['available', 'busy'],
    default: 'available'
  },
  contact: { type: String, required: true },
  vehicle: String,
  currentRoute: String,
  assignments: [assignmentSchema],
  lastActivity: { 
    type: Date, 
    default: Date.now 
  }
}, { timestamps: true });

module.exports = mongoose.model('Agent', agentSchema);