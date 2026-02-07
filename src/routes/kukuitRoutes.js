// const express = require("express");
// const router = express.Router();
// const {
//   createKukuit,
//   getAllKukuits,
//   getKukuitById,
//   assignQualityTeam,
//   addItem,
//   updateItemStatus,
//   requestApproval,
// } = require("../controllers/kukuitController");
// const { auth } = require("../middlewares/auth");

// // Route to create a Kukuit
// router.post("/add", auth, createKukuit);

// // Route to get all Kukuits
// router.get("/get", getAllKukuits);
// router.get("/getKukuitById", auth, getKukuitById);

// // Route to assign a quality team
// router.post("/assign-team/:pickupId", auth, assignQualityTeam);

// // Route to add an item
// router.post("/add-item/:pickupId", auth, addItem);

// // Route to update item status
// router.put("/update-item-status/:itemId", auth, updateItemStatus);

// // Route to request approval
// router.post("/request-approval/:pickupId", auth, requestApproval);

// module.exports = router;





// const express = require("express");
// const router = express.Router();
// const {
//   createKukuit,
//   getAllKukuits,
//   getKukuitById,
//   assignQualityTeam,
//   addItemByTeam,
//   updateItemStatus,
//   approvePickup,
//   createOrder,
//   updateDeliveryStatus,
//   getSellerDashboard,
//   subscribeToSales,
// } = require("../controllers/kukuitController");
// const { auth } = require("../middlewares/auth");
// const { adminauth } = require("../middlewares/adminAuth");

// // Route to create a Kukuit (seller access)
// router.post("/add", auth, createKukuit);

// // Route to get all Kukuits (admin only)
// router.get("/get", getAllKukuits);

// // Route to get Kukuits by seller (seller read-only)
// router.get("/getKukuitById", auth, getKukuitById);

// // Route to assign a quality team (admin only)
// router.post("/assign-team/:pickupId", assignQualityTeam);

// // Route to add items by KuKu team (admin only)
// router.post("/admin/add-item/:pickupId", adminauth, addItemByTeam);

// // Route to update item status (admin only)
// router.put("/update-item-status/:itemId", adminauth, updateItemStatus);

// // Route to approve pickup (admin only)
// router.post("/admin/approve-pickup/:pickupId", adminauth, approvePickup);

// // Route to create an order (buyer access)
// router.post("/orders", auth, createOrder);

// // Route to update delivery status (admin only)
// router.put("/orders/:orderId/delivery", adminauth, updateDeliveryStatus);

// // Route to get seller dashboard (seller read-only)
// router.get("/dashboard/:sellerId", auth, getSellerDashboard);

// // Route to subscribe to sales (seller read-only)
// router.get("/sales/:kukuitId", subscribeToSales);

// module.exports = router;








const express = require("express");
const router = express.Router();
const {
  createKukuit,
  getAllKukuits,
  getKukitsById,
  getKukuitBySellerId,
  approveKukuitRequest,
  rejectKukuitRequest,
  assignPickupTeam,
  updatePickupStatus,
  assignQualityTeam,
  addItemByTeam,
  completeQualityCheck,
  getSellerDashboard,
  updateKukuit,
} = require("../controllers/kukuitController");
const { auth } = require("../middlewares/auth");
const { adminauth } = require("../middlewares/adminAuth");

// Route to create a Kukuit request (seller access)
router.post("/add", auth, createKukuit);

// Route to get all Kukuits (admin only)
router.get("/get", adminauth, getAllKukuits);


router.get("/get/:id",  getKukitsById);

// Route to get Kukuits by seller (seller read-only)
router.get("/getKukuitById", auth, getKukuitBySellerId);

// Route to approve Kukuit request (admin only)
router.post("/approve-request/:pickupId", adminauth, approveKukuitRequest);

// Route to reject Kukuit request (admin only)
router.post("/reject-request/:pickupId", adminauth, rejectKukuitRequest);

// Route to assign pickup team (admin only)
router.post("/assign-pickup-team/:pickupId", adminauth, assignPickupTeam);

// Route to update pickup status (admin/pickup team)
router.put("/update-pickup-status/:pickupId", adminauth, updatePickupStatus);

// Route to assign quality team (admin only)
router.post("/assign-quality-team/:pickupId", adminauth, assignQualityTeam);

// Route to add items by team (admin only)
router.post("/admin/add-item/:pickupId", adminauth, addItemByTeam);

// Route to complete quality check (admin only)
router.post("/complete-quality-check/:pickupId", adminauth, completeQualityCheck);

// Route to get seller dashboard (seller read-only)
router.get("/dashboard/:sellerId", auth, getSellerDashboard);
router.patch("/:id", adminauth, updateKukuit);

module.exports = router;