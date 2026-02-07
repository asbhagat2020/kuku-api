const express = require('express');
const router = express.Router();
const { auth } = require('../middlewares/auth');
const { getMonthlyCO2, getOrderCO2 } = require('../controllers/co2Controller');



router.get('/monthly', auth, getMonthlyCO2);
router.get('/order/:orderId', auth, getOrderCO2);

module.exports = router;