

const mongoose = require('mongoose');

const shippingAddressSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Shipping address name is required'],
    example: 'John Doe',
  },
  mob_no_country_code: {
    type: String,
    required: [true, 'Country code for mobile number is required'],
    example: '971',
  },
  mobile_number: {
    type: String,
    required: [true, 'Mobile number is required'],
    example: '505186403',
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
    example: '43',
  },
  building_name: {
    type: String,
    required: [true, 'Building name is required'],
    example: 'building_name',
  },
  area: {
    type: String,
    required: [true, 'Area is required'],
    example: 'area',
  },
  landmark: {
    type: String,
    // required: [true, 'Landmark is required'],
    required: false,
    example: 'landmark',
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    enum: {
      values: [
        'Abu Dhabi',
        'Ajman',
        'Al-Ain',
        'Dubai',
        'Fujairah',
        'Ras Al Khaimah',
        'Sharjah',
        'Umm Al-Quwain'
      ],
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
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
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
}, {
  timestamps: true,
});

module.exports = mongoose.model('Address', shippingAddressSchema);
