const mongoose = require('mongoose');

const warehouseAddressSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Warehouse name is required'],
    example: 'Kuku Main Warehouse',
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
    example: 'Kuku Warehouse Building',
  },
  area: {
    type: String,
    required: [true, 'Area is required'],
    example: 'Warehouse Area',
  },
  landmark: {
    type: String,
    required: [true, 'Landmark is required'],
    example: 'Warehouse Landmark',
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
    example: 'warehouse@kuku.com',
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true,  // Yeh admin ke under link hoga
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

warehouseAddressSchema.index({ admin: 1, isDefault: 1 }, { unique: true, partialFilterExpression: { isDefault: true } });

module.exports = mongoose.models.WarehouseAddress || mongoose.model('WarehouseAddress', warehouseAddressSchema);