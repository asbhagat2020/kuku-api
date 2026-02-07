const BillingAddressModel = require('../models/billingAddress');

const addBillingAddress = async (req, res) => {
    try {
        const userId = req.user._id;
        const { address1, address2, landmark, phoneNumber } = req.body;

        const userBilling = await BillingAddressModel.findOne({ user: userId });

        const newAddress = { address1, address2, landmark, phoneNumber };

        if (userBilling) {
            userBilling.addresses.push(newAddress);
            await userBilling.save();
            return res.status(200).json({ message: 'Billing address added', addresses: userBilling.addresses });
        } else {
            const created = await BillingAddressModel.create({
                user: userId,
                addresses: [newAddress]
            });
            return res.status(201).json({ message: 'Billing address created', addresses: created.addresses });
        }
    } catch (error) {
        console.log("Error", error);
        return res.status(500).json({ message: 'Error adding billing address', error: error.message });
    }
};
const editBillingAddress = async (req, res) => {
    try {
        const userId = req.user._id;
        const { addressId } = req.params;
        const { address1, address2, landmark, phoneNumber } = req.body;

        const billingDoc = await BillingAddressModel.findOne({ user: userId });
        if (!billingDoc) return res.status(404).json({ message: 'Billing record not found' });

        const address = billingDoc.addresses.id(addressId);
        if (!address) return res.status(404).json({ message: 'Address not found' });

        address.address1 = address1;
        address.address2 = address2;
        address.landmark = landmark;
        address.phoneNumber = phoneNumber;

        await billingDoc.save();

        return res.status(200).json({ message: 'Billing address updated', addresses: billingDoc.addresses });
    } catch (error) {
        return res.status(500).json({ message: 'Error updating billing address', error: error.message });
    }
};

const deleteBillingAddress = async (req, res) => {
    try {
        const userId = req.user._id;
        const { addressId } = req.params;

        const billingDoc = await BillingAddressModel.findOne({ user: userId });
        if (!billingDoc) return res.status(404).json({ message: 'Billing record not found' });

        const addressIndex = billingDoc.addresses.findIndex(
            addr => addr._id.toString() === addressId
        );
        if (addressIndex === -1) return res.status(404).json({ message: 'Address not found' });

        billingDoc.addresses.splice(addressIndex, 1);
        await billingDoc.save();

        return res.status(200).json({
            message: 'Billing address deleted',
            addresses: billingDoc.addresses
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error deleting billing address',
            error: error.message
        });
    }
};



const getAllBillingAddresses = async (req, res) => {
    try {
        const userId = req.user._id;

        const billingDoc = await BillingAddressModel.findOne({ user: userId });
        if (!billingDoc) return res.status(404).json({ message: 'No billing addresses found' });

        return res.status(200).json({ addresses: billingDoc.addresses });
    } catch (error) {
        return res.status(500).json({ message: 'Error fetching billing addresses', error: error.message });
    }
};


module.exports = {
    addBillingAddress,
    editBillingAddress,
    deleteBillingAddress,
    getAllBillingAddresses
}