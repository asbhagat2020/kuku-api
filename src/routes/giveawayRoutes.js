const express = require("express");
const router = express.Router();
const giveawayController = require("../controllers/giveawayController");
const { auth } = require("../middlewares/auth");
const { adminauth } = require("../middlewares/adminAuth");

// Website routes (protected by user auth)
router.post("/giveaways", auth, giveawayController.createGiveaway);
router.get("/giveaways", auth, giveawayController.getAllGiveaways);
router.get("/giveaways-admin", giveawayController.getAllGiveaways);
router.get("/giveaways/:id", giveawayController.getGiveawayById);
router.get("/get/:id", giveawayController.getGiveraysById);
router.post("/approve-request/:giveawayId", adminauth, giveawayController.approveGiveawayRequest);

// POST /api/giveaways/reject-request/:giveawayId
router.post("/reject-request/:giveawayId", adminauth, giveawayController.rejectGiveawayRequest);

// Admin routes (protected by admin auth and permissions)
router.patch(
  "/admin/giveaways/:id",
  adminauth,
  giveawayController.updateGiveaway
);
router.delete(
  "/admin/giveaways/:id",
  adminauth,
  giveawayController.deleteGiveaway
);

module.exports = router;