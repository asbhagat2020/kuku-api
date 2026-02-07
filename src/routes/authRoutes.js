const express = require("express");
const { auth } = require("../middlewares/auth");
const {
  loginOtp,
  socialLogin,
  registerOtp,
  socialRegister,
  verifyLoginOtp,
  verifyRegisterOtp,
  updateUserDetails,
  checkUserVerified,
  getUserDetails,
  googleLogin,
  googleRegister,

} = require("../controllers/authController");

const router = express.Router();

router.get("/uservalid", auth, checkUserVerified);
router.get("/UserDetails/:Id", getUserDetails);
router.post("/login/otp", loginOtp);
router.post("/register/otp", registerOtp);
router.post("/login/social", socialLogin);
router.post("/login/google", googleLogin);
router.post("/register/google", googleRegister);
router.post("/register/social", socialRegister);
router.post("/otp/login/verify", verifyLoginOtp);
router.post("/otp/register/verify", verifyRegisterOtp);
router.patch("/update/details/:userId", auth, updateUserDetails);



module.exports = router;
