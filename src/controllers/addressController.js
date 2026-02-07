const Address = require("../models/address");

// Create a new address
exports.createAddress = async (req, res) => {
  try {
    const { isDefault } = req.body;

    const newAddress = new Address({
      ...req.body,
      user: req.user._id,
    });

    if (isDefault) {
      await Address.updateMany(
        { user: req.user._id, isDefault: true },
        { $set: { isDefault: false } }
      );
    }

    const savedAddress = await newAddress.save();
    res
      .status(201)
      .json({ message: "Address created successfully", address: savedAddress });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error creating address", error: error.message });
  }
};

// Get all addresses for the logged-in user
exports.getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ user: req.user._id });
    res.status(200).json({ addresses });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching addresses", error: error.message });
  }
};



// exports.editAddress = async (req, res) => {
//   try {
//     const { addressId } = req.params;
//     const {
//       addressName,
//       phoneNumber,
//       apartmentName,
//       apartmentDetails,
//       area,
//       landmark,
//       city,
//       country,
//       address_type,
//       alternate_phone,
//       isDefault,
//     } = req.body;

//     // Validate required fields (excluding alternate_phone)
//     if (
//       !addressName ||
//       !phoneNumber ||
//       !apartmentName ||
//       !apartmentDetails ||
//       !area ||
//       !landmark ||
//       !city ||
//       !country ||
//       !address_type
//     ) {
//       return res.status(400).json({ message: "Missing required fields" });
//     }

//     // If this address is marked as default, unset the previous default address
//     if (isDefault) {
//       await Address.updateMany(
//         { user: req.user._id, isDefault: true },
//         { $set: { isDefault: false } }
//       );
//     }

//     // Split phoneNumber into country code and mobile number
//     let mob_no_country_code = phoneNumber ? phoneNumber.slice(0, 3) : "971";
//     let mobile_number = phoneNumber ? phoneNumber.slice(3) : "";

//     // Prepare update data with all required fields
//     const updateData = {
//       name: addressName,
//       mob_no_country_code,
//       mobile_number,
//       house_no: apartmentDetails,
//       building_name: apartmentName,
//       area: area,
//       landmark: landmark,
//       city: city,
//       address_type: address_type,
//       country: country,
//       isDefault: isDefault,
//       ...(alternate_phone && {
//         alt_ph_country_code: alternate_phone.slice(0, 3) || "971",
//         alternate_phone: alternate_phone.slice(3) || "",
//       }), // Include alternate_phone only if provided
//     };

//     // Update the address
//     const updatedAddress = await Address.findOneAndUpdate(
//       { _id: addressId, user: req.user._id },
//       { $set: updateData },
//       { new: true, runValidators: true }
//     );

//     if (!updatedAddress) {
//       return res
//         .status(404)
//         .json({ message: "Address not found or not authorized" });
//     }

//     res.status(200).json({
//       message: "Address updated successfully",
//       address: updatedAddress,
//     });
//   } catch (error) {
//     res
//       .status(500)
//       .json({ message: "Error updating address", error: error.message });
//   }
// };

// Delete an address

exports.editAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const {
      name,
      mob_no_country_code,
      mobile_number,
      house_no,
      building_name,
      area,
      landmark,
      city,
      country,
      address_type,
      alt_ph_country_code,
      alternate_phone,
      isDefault,
    } = req.body;

    // Validate required fields
    if (
      !name ||
      !mob_no_country_code ||
      !mobile_number ||
      !house_no ||
      !building_name ||
      !area ||
      // !landmark ||
      !city ||
      !country ||
      !address_type
    ) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // If this address is marked as default, unset the previous default address
    if (isDefault) {
      await Address.updateMany(
        { user: req.user._id, isDefault: true },
        { $set: { isDefault: false } }
      );
    }

    // Prepare update data with all required fields
    const updateData = {
      name,
      mob_no_country_code,
      mobile_number,
      house_no,
      building_name,
      area,
      landmark: landmark || "",
      city,
      country,
      address_type,
      isDefault,
      ...(alternate_phone && {
        alt_ph_country_code: alt_ph_country_code || "971",
        alternate_phone,
      }), // Include alternate_phone only if provided
    };

    // Update the address
    const updatedAddress = await Address.findOneAndUpdate(
      { _id: addressId, user: req.user._id },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedAddress) {
      return res
        .status(404)
        .json({ message: "Address not found or not authorized" });
    }

    res.status(200).json({
      message: "Address updated successfully",
      address: updatedAddress,
    });
  } catch (error) {
    console.error("Error updating address:", error); // Debugging ke liye
    res
      .status(500)
      .json({ message: "Error updating address", error: error.message });
  }
};


exports.deleteAddress = async (req, res) => {
  try {
    const { addressId } = req.params;

    const deletedAddress = await Address.findOneAndDelete({
      _id: addressId,
      user: req.user._id,
    });
    const allAddress = await Address.find({
      user: req.user._id,
    });

    if (!deletedAddress) {
      return res
        .status(404)
        .json({ message: "Address not found or not authorized" });
    }

    res
      .status(200)
      .json({ message: "Address deleted successfully", address: allAddress });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error deleting address", error: error.message });
  }
};

// Set an address as the default
exports.setDefaultAddress = async (req, res) => {
  try {
    const { addressId } = req.params;

    await Address.updateMany(
      { user: req.user._id, isDefault: true },
      { $set: { isDefault: false } }
    );

    const updatedAddress = await Address.findOneAndUpdate(
      { _id: addressId, user: req.user._id },
      { isDefault: true },
      { new: true }
    );

    const allAddress = await Address.find({ user: req.user._id });

    if (!updatedAddress) {
      return res
        .status(404)
        .json({ message: "Address not found or not authorized" });
    }

    res.status(200).json({
      message: "Default address set successfully",
      address: allAddress,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error setting default address", error: error.message });
  }
};
