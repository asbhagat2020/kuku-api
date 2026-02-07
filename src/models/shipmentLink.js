
// const mongoose = require('mongoose');

// const AwbSchema = new mongoose.Schema({
//   type: {
//     type: String,
//     enum: ['pickup', 'delivery', 'qcReject', 'rentedReturn', 'returnBuyerPickup', 'returnSellerDelivery', 'other'],
//     required: true
//   },
//   awbNumber: {
//     type: String,
//     required: true
//   },
//   createdAt: {
//     type: Date,
//     default: Date.now
//   },
// });

// const ShipmentLinkSchema = new mongoose.Schema({
//   orderId: {
//     type: String,
//     required: true
//   },
//   awbs: [AwbSchema], // Array of AWB objects
//   createdAt: {
//     type: Date,
//     default: Date.now
//   }
// });

// const ShipmentLink = mongoose.model('ShipmentLink', ShipmentLinkSchema);
// module.exports = ShipmentLink;



const mongoose = require('mongoose');

const AwbSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'pickup', 
      'delivery', 
      'qcReject', 
      'rentedReturn', 
      'returnBuyerPickup', 
      'returnSellerDelivery',
      'returnQCReject',
      'rentedReturnBuyerPickup',
      'rentedReturnSellerDelivery',
      'rentedReturnQCReject',
      'other'
    ],
    required: true
  },
  awbNumber: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
});

const ShipmentLinkSchema = new mongoose.Schema({
  orderId: {
    type: String,
    required: true
  },
  awbs: [AwbSchema], // Array of AWB objects
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const ShipmentLink = mongoose.model('ShipmentLink', ShipmentLinkSchema);
module.exports = ShipmentLink;