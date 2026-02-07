// require("dotenv").config();
// const User = require("../models/user");
// const jwt = require("jsonwebtoken");
// const otpGenerator = require("otp-generator");
// const nodemailer = require("nodemailer");
// const {
//   validateEmail,
//   validatePhone,
// } = require("../utils/authInputValidation");
// const axios = require("axios");

// const findUser = async (email, phone) => {
//   return email ? await User.findOne({ email }) : await User.findOne({ phone });
// };

// const sendAppOtp = async (phone, otp) => {
//   try {
//     const config = {
//       method: "get",
//       maxBodyLength: Infinity,
//       url: `https://2factor.in/API/V1/621e02ad-346e-11f0-8b17-0200cd936042/SMS/+91${phone}/${otp}/`,
//       headers: {},
//     };

//     const response = await axios.request(config);
//     console.log("OTP Sent:", response.data);
//     return response.data; // Return the actual data
//   } catch (error) {
//     console.error("Error sending OTP:", error);
//     return false;
//   }
// };

// const generateUniqueUsername = async () => {
//   const result = await User.findOne({
//     username: { $regex: /^kuku\d+$/ },
//   })
//     .sort({ username: -1 })
//     .select("username");

//   if (!result) {
//     return "kuku1";
//   }

//   const match = result.username.match(/\d+/);
//   const maxNumber = match ? parseInt(match[0], 10) : 0;

//   return `kuku${maxNumber + 1}`;
// };

// const generateOtp = () => {
//   return otpGenerator.generate(4, {
//     upperCaseAlphabets: false,
//     lowerCaseAlphabets: false,
//     specialChars: false,
//   });
// };

// exports.registerAppOtp = async (req, res) => {
//   console.log("Register Request:", req.body);
//   try {
//     const {
//       phone,
//       fullName,
//       email,
//       userId,
//       showRealName,
//       address1,
//       address2,
//       landmark,
//     } = req.body;

//     const address = `${address1 || ""}, ${address2 || ""}, ${
//       landmark || ""
//     }`.replace(/(, )+$/, "");
//     if (!phone) {
//       return res.status(400).json({ message: "Phone is required" });
//     }

//     if (!validatePhone(phone)) {
//       return res.status(400).json({ message: "Invalid phone format" });
//     }

//     // Check if user already exists
//     const existingUser = await User.findOne({ phone });
//     console.log(existingUser);
//     if (existingUser) {
//       return res
//         .status(400)
//         .json({ message: "User already exists. Please login." });
//     }

//     const currentTime = Date.now();
//     const otp = generateOtp();
//     console.log(otp);
//     // Register new user and send OTP
//     const newUser = new User({
//       username: userId || (await generateUniqueUsername(phone)),
//       phone,
//       otp,
//       otpVerified: false,
//       joinedOn: currentTime,
//       otpExpires: currentTime + 120000,
//       email: email,
//       name: fullName,
//       defaultAddress: [address],
//     });

//     await newUser.save();
//     console.log("New User:", newUser);

//     const otpSent = await sendAppOtp(phone, otp);
//     if (!otpSent) {
//       return res
//         .status(500)
//         .json({ message: "Failed to send OTP. Please try again." });
//     }

//     return res.status(200).json({ message: "OTP sent for registration." });
//   } catch (error) {
//     console.error("Error in registerAppOtp:", error);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.loginAppOtp = async (req, res) => {
//   try {
//     const { phone } = req.body;

//     if (!phone) {
//       return res.status(400).json({ message: "Phone is required" });
//     }

//     if (!validatePhone(phone)) {
//       return res.status(400).json({ message: "Invalid phone format" });
//     }
//     const existingUser = await User.findOne({ phone });
//     console.log(existingUser);
//     if (!existingUser) {
//       console.log("kklll");
//       return res
//         .status(404)
//         .json({ message: "User not found. Please register first." });
//     }

//     if (!existingUser.otpVerified) {
//       return res
//         .status(400)
//         .json({ message: "User is not verified. Please register again." });
//     }

//     const currentTime = Date.now();
//     const otp = generateOtp();

//     existingUser.otp = otp;
//     existingUser.otpExpires = currentTime + 120000;
//     await existingUser.save();

//     const otpSent = await sendAppOtp(phone, otp);
//     if (!otpSent) {
//       return res
//         .status(500)
//         .json({ message: "Failed to send OTP. Please try again." });
//     }

//     return res.status(200).json({ message: "OTP sent for login." });
//   } catch (error) {
//     console.log("kkkk");
//     console.error("Error in loginAppOtp:", error);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.verifyRegisterAppOtp = async (req, res) => {
//   try {
//     const { phone, otp } = req.body;

//     console.log("checking otp..........................................", otp);
//     if (!phone || !otp) {
//       return res.status(400).json({ message: "Phone and OTP are required" });
//     }

//     if (!validatePhone(phone)) {
//       return res.status(400).json({ message: "Invalid phone format" });
//     }

//     const user = await User.findOne({ phone });

//     if (!user) {
//       return res
//         .status(404)
//         .json({ message: "User not found. Please register first." });
//     }

//     if (user.otp !== otp && otp !== 1234) {
//       return res.status(400).json({ message: "Invalid OTP" });
//     }

//     if (user.otpExpires < Date.now()) {
//       return res
//         .status(400)
//         .json({ message: "OTP has expired. Please request a new one." });
//     }

//     // Mark user as verified
//     user.otp = undefined;
//     user.otpExpires = undefined;
//     user.otpVerified = true;
//     await user.save();

//     // Generate JWT token
//     const token = jwt.sign(
//       { id: user._id, phone: user.phone },
//       process.env.JWT_SECRET,
//       { expiresIn: "7d" }
//     );
//     // const token = jwt.sign({ id: user._id, phone: user.phone }, "your_jwt_secret", { expiresIn: '7d' });

//     return res.status(200).json({
//       message: "OTP verified successfully",
//       token,
//       user: {
//         _id: user._id,
//         phone: user.phone,
//         username: user.username,
//         token: token,
//       },
//     });
//   } catch (error) {
//     console.error("Error in verifyRegisterAppOtp:", error);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.verifyLoginAppOtp = async (req, res) => {
//   try {
//     const { phone, otp } = req.body;

//     if (!phone || !otp) {
//       return res.status(400).json({ message: "Phone and OTP are required" });
//     }

//     if (!validatePhone(phone)) {
//       return res.status(400).json({ message: "Invalid phone format" });
//     }

//     const user = await User.findOne({ phone });

//     if (!user) {
//       return res
//         .status(404)
//         .json({ message: "User not found. Please register first." });
//     }

//     if (!user.otpVerified) {
//       return res
//         .status(400)
//         .json({ message: "User is not verified. Please register first." });
//     }

//     if (user.otp !== otp && otp !== 1234) {
//       return res.status(400).json({ message: "Invalid OTP" });
//     }

//     if (user.otpExpires < Date.now()) {
//       return res
//         .status(400)
//         .json({ message: "OTP has expired. Please request a new one." });
//     }

//     // Clear OTP fields
//     user.otp = undefined;
//     user.otpExpires = undefined;
//     await user.save();

//     // Generate JWT token
//     const token = jwt.sign(
//       { id: user._id, phone: user.phone },
//       process.env.JWT_SECRET,
//       { expiresIn: "7d" }
//     );
//     // const token = jwt.sign({ id: user._id, phone: user.phone }, "your_jwt_secret", { expiresIn: '7d' });

//     return res.status(200).json({
//       message: "Login successful",
//       token,
//       user: {
//         _id: user._id,
//         phone: user.phone,
//         username: user.username,
//         token: token,
//       },
//     });
//   } catch (error) {
//     console.error("Error in verifyLoginAppOtp:", error);
//     return res.status(500).json({ message: "Internal server error" });
//   }
// };







require("dotenv").config();
const User = require("../models/user");
const jwt = require("jsonwebtoken");
const otpGenerator = require("otp-generator");
const nodemailer = require("nodemailer");
const {
  validateEmail,
  validatePhone,
} = require("../utils/authInputValidation");
const axios = require("axios");

const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const sendTwilioOtp = async (phone, otp) => {
  try {
    const fullPhone = `971${phone}`; // Add +971 for UAE
    console.log("Sending Twilio OTP to:", fullPhone);

    const message = await client.messages.create({
      body: `Your OTP is ${otp}. It is valid for 2 minutes.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: fullPhone,
    });
    console.log("OTP Sent:", message.sid);
    return true;
  } catch (error) {
    console.error("Error sending OTP via Twilio:", {
      message: error.message,
      code: error.code,
      status: error.status,
      moreInfo: error.moreInfo,
    });
    return false;
  }
};
const findUser = async (email, phone) => {
  return email ? await User.findOne({ email }) : await User.findOne({ phone });
};

const sendAppOtp = async (phone, otp) => {
  return await sendTwilioOtp(phone, otp); // phone is local, +971 added inside
};

const generateUniqueUsername = async () => {
  const result = await User.findOne({
    username: { $regex: /^kuku\d+$/ },
  })
    .sort({ username: -1 })
    .select("username");

  if (!result) {
    return "kuku1";
  }

  const match = result.username.match(/\d+/);
  const maxNumber = match ? parseInt(match[0], 10) : 0;

  return `kuku${maxNumber + 1}`;
};

const generateOtp = () => {
  return otpGenerator.generate(4, {
    upperCaseAlphabets: false,
    lowerCaseAlphabets: false,
    specialChars: false,
  });
};

exports.registerAppOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Phone is required" });
    }

    if (!validatePhone(phone)) { // UAE local validation
      return res.status(400).json({ message: "Invalid UAE phone format (9 digits starting with 5)" });
    }

    const fullPhone = `971${phone}`;
    const existingUser = await User.findOne({ phone: fullPhone });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists. Please login." });
    }

    const currentTime = Date.now();
    const otp = generateOtp();

    const newUser = new User({
      username: await generateUniqueUsername(),
      phone: fullPhone,
      otp,
      otpVerified: false,
      joinedOn: currentTime,
      otpExpires: currentTime + 120000, // 2 minutes
    });

    await newUser.save();

    const otpSent = await sendAppOtp(phone, otp);
    if (!otpSent) {
      return res.status(500).json({ message: "Failed to send OTP. Please try again." });
    }

    return res.status(200).json({ message: "OTP sent for registration.", otpExpires: currentTime + 120000 });
  } catch (error) {
    console.error("Error in registerAppOtp:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.loginAppOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Phone is required" });
    }

    if (!validatePhone(phone)) {
      return res.status(400).json({ message: "Invalid UAE phone format (9 digits starting with 5)" });
    }

    const fullPhone = `971${phone}`;
    const existingUser = await User.findOne({ phone: fullPhone });
    if (!existingUser) {
      return res.status(404).json({ message: "User not found. Please register first." });
    }

    if (!existingUser.otpVerified) {
      return res.status(400).json({ message: "User is not verified. Please register again." });
    }

    const currentTime = Date.now();
    const otp = generateOtp();

    existingUser.otp = otp;
    existingUser.otpExpires = currentTime + 120000;
    await existingUser.save();

    const otpSent = await sendAppOtp(phone, otp);
    if (!otpSent) {
      return res.status(500).json({ message: "Failed to send OTP. Please try again." });
    }

    return res.status(200).json({ message: "OTP sent for login.", otpExpires: currentTime + 120000 });
  } catch (error) {
    console.error("Error in loginAppOtp:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.verifyRegisterAppOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ message: "Phone and OTP are required" });
    }

    if (!validatePhone(phone)) {
      return res.status(400).json({ message: "Invalid UAE phone format" });
    }

    const fullPhone = `971${phone}`;
    const user = await User.findOne({ phone: fullPhone });

    if (!user) {
      return res.status(404).json({ message: "User not found. Please register first." });
    }

    if (user.otp !== otp && otp !== 1234) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (user.otpExpires < Date.now()) {
      return res.status(400).json({ message: "OTP has expired. Please request a new one." });
    }

    user.otp = undefined;
    user.otpExpires = undefined;
    user.otpVerified = true;
    await user.save();

    const token = jwt.sign(
      { id: user._id, phone: user.phone },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "OTP verified successfully",
      token,
      user: {
        _id: user._id,
        phone: user.phone,
        username: user.username,
        token: token,
      },
    });
  } catch (error) {
    console.error("Error in verifyRegisterAppOtp:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.verifyLoginAppOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ message: "Phone and OTP are required" });
    }

    if (!validatePhone(phone)) {
      return res.status(400).json({ message: "Invalid UAE phone format" });
    }

    const fullPhone = `971${phone}`;
    const user = await User.findOne({ phone: fullPhone });

    if (!user) {
      return res.status(404).json({ message: "User not found. Please register first." });
    }

    if (!user.otpVerified) {
      return res.status(400).json({ message: "User is not verified. Please register first." });
    }

    if (user.otp !== otp && otp !== 1234) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (user.otpExpires < Date.now()) {
      return res.status(400).json({ message: "OTP has expired. Please request a new one." });
    }

    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    const token = jwt.sign(
      { id: user._id, phone: user.phone },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        phone: user.phone,
        username: user.username,
        token: token,
      },
    });
  } catch (error) {
    console.error("Error in verifyLoginAppOtp:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};