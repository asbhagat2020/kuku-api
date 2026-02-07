const express = require("express");
const {
    registerAppOtp,
    verifyRegisterAppOtp,
    loginAppOtp,
    verifyLoginAppOtp,
} = require("../controllers/appLoginController");

const router = express.Router();

router.post('/otp/register/registerAppOtp', registerAppOtp);
router.post('/otp/register/verifyRegisterAppOtp', verifyRegisterAppOtp);

router.post('/otp/login/loginAppOtp', loginAppOtp);
router.post('/otp/login/verifyLoginAppOtp', verifyLoginAppOtp);

module.exports = router;
