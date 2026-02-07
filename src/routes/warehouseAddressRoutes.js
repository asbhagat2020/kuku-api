const express = require('express');
const router = express.Router();
const { addWarehouseAddress, getWarehouseAddresses, deleteWarehouseAddress, updateWarehouseAddress } = require('../controllers/warehouseAddressController');
const { adminauth } = require("../middlewares/adminAuth");

router.post('/add', adminauth, addWarehouseAddress);
router.get('/', adminauth, getWarehouseAddresses);
router.patch('/:id', adminauth,  updateWarehouseAddress);
router.delete('/:id', adminauth,  deleteWarehouseAddress);

module.exports = router;