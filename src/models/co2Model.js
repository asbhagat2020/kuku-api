const mongoose = require('mongoose');

const co2Schema = new mongoose.Schema(
  {
    co2Id: {
      type: String,
      unique: true,
      default: () => Math.random().toString(36).substr(2, 9),
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    co2Saved: {
      type: Number,
      required: true,
      default: 0,
    },
    co2Emitted: {
      type: Number,
      required: true,
      default: 0,
    },
    category: {
      type: String,
      required: true,
    },
    monthYear: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['purchase', 'sell'],
      required: true,
    }, // New field to differentiate
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('CO2', co2Schema);