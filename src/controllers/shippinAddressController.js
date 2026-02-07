const ShippingAddressModel = require("../models/shippingAddress");

const addShippingAddress = async (req, res) => {
    try {
        const userId = req.user._id;
        const { address1, address2, landmark, phoneNumber } = req.body;

        const userShipping = await ShippingAddressModel.findOne({ user: userId });

        const newAddress = { address1, address2, landmark, phoneNumber };

        if (userShipping) {
            userShipping.addresses.push(newAddress);
            await userShipping.save();
            res.status(200).json({ message: 'Address added', addresses: userShipping.addresses });
        } else {
            const created = await ShippingAddressModel.create({
                user: userId,
                addresses: [newAddress]
            });
            return res.status(201).json({ message: 'Address added', addresses: created.addresses });
        }
    } catch (error) {
        return res.status(500).json({ message: 'Error adding address', error: error.message });
    }
};




const editShippingAddress = async (req, res) => {
    try {
        const userId = req.user._id;
        const { addressId } = req.params;
        const { address1, address2, landmark, phoneNumber } = req.body;

        const shippingDoc = await ShippingAddressModel.findOne({ user: userId });
        if (!shippingDoc) return res.status(404).json({ message: 'Shipping record not found' });

        const address = shippingDoc.addresses.id(addressId);
        if (!address) return res.status(404).json({ message: 'Address not found' });

        address.address1 = address1;
        address.address2 = address2;
        address.landmark = landmark;
        address.phoneNumber = phoneNumber;

        await shippingDoc.save();

        return res.status(200).json({ message: 'Address updated', addresses: shippingDoc.addresses });
    } catch (error) {
        res.status(500).json({ message: 'Error editing address', error: error.message });
    }
};



const deleteShippingAddress = async (req, res) => {
    try {
      const userId = req.user._id;
      const { addressId } = req.params;
  
      const shippingDoc = await ShippingAddressModel.findOne({ user: userId });
      if (!shippingDoc) return res.status(404).json({ message: 'Shipping record not found' });
  
      const addressIndex = shippingDoc.addresses.findIndex(addr => addr._id.toString() === addressId);
      if (addressIndex === -1) return res.status(404).json({ message: 'Address not found' });
  
      // Remove the address from the array
      shippingDoc.addresses.splice(addressIndex, 1);
      await shippingDoc.save();
  
      return res.status(200).json({ message: 'Address deleted', addresses: shippingDoc.addresses });
    } catch (error) {
      console.log("Error", error);
      res.status(500).json({ message: 'Error deleting address', error: error.message });
    }
  };  

const getAllShippingAddresses = async (req, res) => {
    try {
        const userId = req.user._id;
        const shippingDoc = await ShippingAddressModel.findOne({ user: userId });
        if (!shippingDoc) return res.status(404).json({ message: 'No addresses found' });

        return res.status(200).json({ addresses: shippingDoc.addresses });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching addresses', error: error.message });
    }
};

module.exports = {
    addShippingAddress,
    editShippingAddress,
    deleteShippingAddress,
    getAllShippingAddresses
}