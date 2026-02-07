const express = require('express');
const router = express.Router();
const bannerController = require('../controllers/bannerController');

router.post('/createBanner', bannerController.createBanner);
router.get('/getBanners',bannerController.getAllBanner)
router.put('/updateBanner/:id',bannerController.updateBanner);
router.delete('/deleteBanner/:id',  bannerController.deleteBanner);

module.exports = router;