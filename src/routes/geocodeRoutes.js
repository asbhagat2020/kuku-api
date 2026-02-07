
const express = require('express');
const router = express.Router();
const { fetchAddress } = require('../controllers/geocodeController');

router.get('/geocode', fetchAddress);

module.exports = router;