





const express = require("express");
const router = express.Router();
const complaintController = require("../controllers/complaintController");

const { auth } = require("../middlewares/auth");    
const { adminauth } = require("../middlewares/adminAuth")
router.post(
  "/send-email",
  auth,                                         
  complaintController.submitComplaint
);

router.get(
  "/",
  adminauth,                                             
  complaintController.getAllComplaints
);

router.get(
  "/:id",
  adminauth,
  complaintController.getComplaintById
);

router.get(
  "/user/:id",
  auth,
  complaintController.getComplaintById
);

router.patch(
  "/:id/reply",
  adminauth,
  complaintController.replyAndUpdateComplaint
);

router.delete(
  "/:id",
  adminauth,
  complaintController.deleteComplaint
);

module.exports = router;