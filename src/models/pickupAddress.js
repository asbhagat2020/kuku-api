const mongoose = require('mongoose');

const pickupAddressSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Pickup address name is required'],
    example: 'Nihil',
  },
  mob_no_country_code: {
    type: String,
    required: [true, 'Country code for mobile number is required'],
    example: '971',
  },
  mobile_number: {
    type: String,
    required: [true, 'Mobile number is required'],
    example: '5650121878',
  },
  alt_ph_country_code: {
    type: String,
    required: false,
    example: '',
  },
  alternate_phone: {
    type: String,
    required: false,
    example: '',
  },
  house_no: {
    type: String,
    required: [true, 'House/Villa/Apartment/Office number is required'],
    example: '23',
  },
  building_name: {
    type: String,
    required: [true, 'Building name is required'],
    example: 'Test',
  },
  area: {
    type: String,
    required: [true, 'Area is required'],
    example: 'ok',
  },
  landmark: {
    type: String,
    // required: [true, 'Landmark is required'],
    required: false,
    example: 'okok',
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    enum: {
      values: ['Abu Dhabi', 'Ajman', 'Al-Ain', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al-Quwain'],
      message: '{VALUE} is not a supported city',
    },
    example: 'Dubai',
  },
  address_type: {
    type: String,
    required: [true, 'Address type is required'],
    enum: {
      values: ['Normal', 'Western'],
      message: '{VALUE} is not a supported address type',
    },
    example: 'Normal',
  },
  email: {
    type: String,
    required: false,
    example: 'example@email.com',
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: function() { return !this.admin; },
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: false,
  },
  isDefault: {
    type: Boolean,
    default: false,
  },
  country: { 
    type: String,
    required: true,
    default: "UAE",
  },
}, { timestamps: true });

module.exports = mongoose.models.PickupAddress || mongoose.model('PickupAddress', pickupAddressSchema);
