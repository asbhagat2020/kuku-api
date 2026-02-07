const WarehouseAddress = require("../models/warehouseAddress");

exports.addWarehouseAddress = async (req, res) => {
  try {
    const adminId = req.admin._id; // Assume auth middleware se admin id aata hai

    // Agar isDefault true hai, to pehle wale defaults false kar do
    if (req.body.isDefault) {
      await WarehouseAddress.updateMany({ admin: adminId, isDefault: true }, { isDefault: false });
    }

    // `rest` hata diya, directly req.body use karo
    const newAddress = new WarehouseAddress({ ...req.body, admin: adminId });
    await newAddress.save();
    res.status(201).json({ message: 'Warehouse address added', address: newAddress });
  } catch (error) {
    res.status(500).json({ message: 'Error adding address', error: error.message });
  }
};

// Baaki functions (get, update, delete) same rahenge
exports.getWarehouseAddresses = async (req, res) => {
  try {
   
    const addresses = await WarehouseAddress.find();
    res.status(200).json(addresses);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching addresses', error: error.message });
  }
};

exports.updateWarehouseAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.admin._id;

    if (req.body.isDefault) {
      await WarehouseAddress.updateMany({ admin: adminId, isDefault: true }, { isDefault: false });
    }

    const updatedAddress = await WarehouseAddress.findOneAndUpdate(
      { _id: id, admin: adminId },
      req.body,
      { new: true }
    );
    if (!updatedAddress) return res.status(404).json({ message: 'Address not found' });
    res.status(200).json({ message: 'Address updated', address: updatedAddress });
  } catch (error) {
    res.status(500).json({ message: 'Error updating address', error: error.message });
  }
};

exports.deleteWarehouseAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.admin._id;
    const deleted = await WarehouseAddress.findOneAndDelete({ _id: id, admin: adminId });
    if (!deleted) return res.status(404).json({ message: 'Address not found' });
    res.status(200).json({ message: 'Address deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting address', error: error.message });
  }
};