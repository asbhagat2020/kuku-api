// const mongoose = require('mongoose');

// const shipmentSchema = new mongoose.Schema({
//   awbNo: { type: String, unique: true }, // Jeebly response se aata hai
//   delivery_type: { type: String, required: true },
//   load_type: { type: String, required: true },
//   consignment_type: { type: String, required: true },
//   description: { type: String },
//   weight: { type: Number, required: true },
//   payment_type: { type: String, enum: ['COD', 'PREPAID'], required: true },
//   cod_amount: { type: Number },
//   num_pieces: { type: Number, required: true },
//   customer_reference_number: { type: String },
//   origin_address_name: { type: String, required: true },
//   origin_address_mob_no_country_code: { type: String },
//   origin_address_mobile_number: { type: String },
//   origin_address_house_no: { type: String, required: true },
//   origin_address_building_name: { type: String, required: true },
//   origin_address_area: { type: String, required: true },
//   origin_address_landmark: { type: String, required: true },
//   origin_address_city: { type: String, required: true },
//   origin_address_type: { type: String, required: true },
//   destination_address_name: { type: String, required: true },
//   destination_address_mob_no_country_code: { type: String },
//   destination_address_mobile_number: { type: String },
//   destination_address_house_no: { type: String, required: true },
//   destination_address_building_name: { type: String, required: true },
//   destination_address_area: { type: String, required: true },
//   destination_address_landmark: { type: String, required: true },
//   destination_address_city: { type: String, required: true },
//   destination_address_type: { type: String, required: true },
//   pickup_date: { type: Date, required: true }
// });

// module.exports = mongoose.model('Shipment', shipmentSchema);




const mongoose = require("mongoose");

const shipmentSchema = new mongoose.Schema(
  {
    awbNo: { type: String, unique: true }, // Jeebly response se aata hai
    delivery_type: {
      type: String,
      required: true,
      enum: ["Same Day", "Next Day"],
    },
    load_type: { type: String, required: true },
    consignment_type: {
      type: String,
      required: true,
      enum: ["FORWARD", "REVERSE"],
    },
    description: {
      type: String,
      maxlength: 200,
    },
    weight: {
      type: Number,
      required: true,
      min: 0,
    },
    payment_type: {
      type: String,
      required: true,
      enum: ["COD", "PREPAID"],
    },
    // cod_amount: {
    //   type: Number,
    //   required: function () {
    //     return this.payment_type === "COD";
    //   },
    //   min: [0.01, "COD amount cannot be zero or less than zero"], // PDF ke hisab se >0
    // },
    cod_amount: { type: Number },
    num_pieces: {
      type: Number,
      required: true,
      min: 1,
    },
    customer_reference_number: { type: String },
    origin_address_name: { type: String, required: true },
    origin_address_mob_no_country_code: { type: String, required: true },
    origin_address_mobile_number: { type: String, required: true },
    origin_address_alt_ph_country_code: { type: String },
    origin_address_alternate_phone: { type: String },
    origin_address_house_no: { type: String, required: true },
    origin_address_building_name: { type: String, required: true },
    origin_address_area: { type: String, required: true },
    origin_address_landmark: { type: String, required: true },
    origin_address_city: {
      type: String,
      required: true,
      enum: [
        "Abu Dhabi",
        "Ajman",
        "Al-Ain",
        "Dubai",
        "Fujairah",
        "Ras Al Khaimah",
        "Sharjah",
        "Umm Al-Quwain",
      ],
    },
    origin_address_type: {
      type: String,
      required: true,
      enum: ["Normal", "Western"],
    },
    destination_address_name: { type: String, required: true },
    destination_address_mob_no_country_code: { type: String, required: true },
    destination_address_mobile_number: { type: String, required: true },
    destination_address_alt_ph_country_code: { type: String },
    destination_address_alternate_phone: { type: String },
    destination_address_house_no: { type: String, required: true },
    destination_address_building_name: { type: String, required: true },
    destination_address_area: { type: String, required: true },
    destination_address_landmark: { type: String, required: true },
    destination_address_city: {
      type: String,
      required: true,
      enum: [
        "Abu Dhabi",
        "Ajman",
        "Al-Ain",
        "Dubai",
        "Fujairah",
        "Ras Al Khaimah",
        "Sharjah",
        "Umm Al-Quwain",
      ],
    },
    destination_address_type: {
      type: String,
      required: true,
      enum: ["Normal", "Western"],
    },
    pickup_date: {
      type: Date,
      required: true,
      validate: {
        validator: function (v) {
          const day = v.getDay();
          const now = new Date();
          return day !== 0 && v >= now; // No Sundays, present or future date
        },
        message:
          "Pickup date must be a present or future date, excluding Sundays",
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Shipment", shipmentSchema);
