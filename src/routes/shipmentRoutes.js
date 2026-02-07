const express = require("express");
const router = express.Router();
const {
  createShipment,
  generateSingleLabel,
  trackShipment,
  cancelShipment,
  createReverseShipment,
  createReverseShipmentKukuit,
  createReverseShipmentGiveaway,
  createReturnReverseShipment,
  createReturnForwardShipment,
  createRentedReturnReverseShipment,
  createRentedReturnForwardShipment,
} = require("../controllers/shipmentController");

router.post("/create", createShipment);
router.post("/create-reverse", createReverseShipment);
router.post('/create-return-reverse', createReturnReverseShipment);
router.post('/create-return-forword', createReturnForwardShipment);
router.post('/create-rented-return-reverse', createRentedReturnReverseShipment);
router.post('/create-rented-return-forword', createRentedReturnForwardShipment);
router.post("/reverse/kukuit", createReverseShipmentKukuit);
router.post("/reverse/giveaway", createReverseShipmentGiveaway);
router.post("/generate", generateSingleLabel);
router.post("/track", trackShipment);
router.post("/cancel", cancelShipment);

module.exports = router;
