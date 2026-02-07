const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
    address1: { type: String, required: true },
    address2: { type: String },
    landmark: { type: String },
    phoneNumber: { type: String, required: true }
});

const userSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    addresses: [addressSchema]
}, {
    timestamps: true
});

const BillingAddressModel = mongoose.model('BillingAddress', userSchema);

module.exports = BillingAddressModel;
