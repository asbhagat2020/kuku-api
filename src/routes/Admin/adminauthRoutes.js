const express = require("express");
const Admin = require("../../models/admin");
const {
  AdminRegister,
  AdminloginSendOtp,
  AdminsocialLogin,
  verifyAdminLoginOtp,
  getAdmin,
  deleteAdmin,
  updateAdminDetails,
  getAdminPermission,
  superAdminCreation,
  saveAdminFcmToken
} = require("../../controllers/Admin/adminauthController");

const { adminauth } = require("../../middlewares/adminAuth");

const router = express.Router();
router.post("/super-admin", superAdminCreation);
router.post("/register/new", adminauth, AdminRegister);
router.get("/get-permissions", adminauth, getAdminPermission);

router.post(
  "/register",
  adminauth,
  AdminRegister
);

router.post("/login/otp", AdminloginSendOtp);

router.post("/login/social", AdminsocialLogin);

router.post("/login/otp/verify", verifyAdminLoginOtp);

router.get("/get", getAdmin);

router.delete("/delete/:id", adminauth, deleteAdmin);

router.patch("/update/:userId", adminauth, updateAdminDetails);


router.post("/save-fcm-token", adminauth, saveAdminFcmToken);









module.exports = router;
