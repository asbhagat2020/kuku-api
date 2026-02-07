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
// const { uploadFile } = require("./uploadController");

// // const findUser = async (email, phone) => {
// //   return email ? await User.findOne({ email }) : await User.findOne({ phone });
// // };

// const findUser = async (email, phone) => {
//   if (email) {
//     return await User.findOne({ email });
//   } else if (phone) {
//     return await User.findOne({ phone });
//   }
//   return null;
// };


// const transporter = nodemailer.createTransport({
//   host: process.env.EMAIL_HOST,
//   port: process.env.EMAIL_PORT,
//   secure: true,
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS,
//   },
// });

// const sendOtp = async (recipient, otp) => {
//   try {
//     await transporter.sendMail({
//       from: process.env.EMAIL_USER,
//       to: recipient,
//       subject: "Your OTP Code",
//       text: `Your OTP is ${otp}. It is valid for 5 minutes.`,
//       html: `<p>Your OTP is <strong>${otp}</strong>. It is valid for 5 minutes.</p>`,
//     });
//     return true;
//   } catch (error) {
//     console.error("Error sending OTP:", error);
//     return false;
//   }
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
//     console.log("otp was send for ashwin...........", response.data);
//     console.log("OTP Sent:", response.data);
//     return response.data; // Return the actual data
//   } catch (error) {
//     console.error("Error sending OTP:", error);
//     return false;
//   }
// };

// const generateToken = (id) => {
//   return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
//   // return jwt.sign({ id }, "your_jwt_secret", { expiresIn: "7d" });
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
//   return otpGenerator.generate(6, {
//     upperCaseAlphabets: false,
//     lowerCaseAlphabets: false,
//     specialChars: false,
//   });
// };


// exports.loginOtp = async (req, res) => {
//   try {
//     const { emailOrPhone } = req.body;
    
//     if (!emailOrPhone) {
//       return res.status(400).json({ message: "Email or phone number is required" });
//     }

//     // Check if input is email or phone
//     const isEmail = validateEmail(emailOrPhone);
//     const isPhone = validatePhone(emailOrPhone);

//     if (!isEmail && !isPhone) {
//       return res.status(400).json({ message: "Invalid email or phone number" });
//     }

//     const user = await findUser(isEmail ? emailOrPhone : null, isPhone ? emailOrPhone : null);
    
//     if (!user) {
//       return res.status(404).json({ message: "User not found, please register" });
//     }

//     const currentTime = Date.now();
    
//     // Check if OTP is already sent and valid
//     if (user.otpExpires && currentTime < user.otpExpires) {
//       return res.status(200).json({
//         message: "OTP has already been sent, please check your email/phone",
//         otpExpires: user.otpExpires,
//         otpSent: true,
//       });
//     }

//     // Generate new OTP
//     const otp = generateOtp();
    
//     // Send OTP based on input type
//     let otpSent;
//     if (isEmail) {
//       otpSent = await sendOtp(emailOrPhone, otp); // Email OTP
//     } else {
//       otpSent = await sendAppOtp(emailOrPhone, otp); // Phone OTP
//     }

//     if (!otpSent) {
//       return res.status(500).json({ message: "Failed to send OTP. Please try again." });
//     }

//     // Save OTP to user
//     user.otp = otp;
//     user.otpExpires = currentTime + 120000; // 2 minutes
//     await user.save();

//     res.status(200).json({
//       message: "OTP sent successfully",
//       otpExpires: currentTime + 120000,
//       otpSent: true,
//     });
    
//   } catch (error) {
//     console.error("Error in loginOtp:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.socialLogin = async (req, res) => {
//   try {
//     const { email } = req.body;

//     if (!email) {
//       return res.status(400).json({ message: "Email is required" });
//     }

//     if (!validateEmail(email)) {
//       return res.status(400).json({ message: "Invalid email format" });
//     }

//     const user = await User.findOne({ email });
//     if (!user) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     const token = generateToken(user._id);

//     res.status(200).json({
//       message: "User login successful",
//       token,
//       user: {
//         _id: user._id,
//         name: user.name,
//         email: user.email,
//         username: user.username,
//       },
//     });
//   } catch (error) {
//     console.error("Error in socialLogin:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };


// exports.registerOtp = async (req, res) => {
//   try {
//     const { emailOrPhone } = req.body;

//     if (!emailOrPhone) {
//       return res.status(400).json({ message: "Email or phone number is required" });
//     }

//     const isEmail = validateEmail(emailOrPhone);
//     const isPhone = validatePhone(emailOrPhone);

//     if (!isEmail && !isPhone) {
//       return res.status(400).json({ message: "Invalid email or phone number" });
//     }

//     const currentTime = Date.now();
//     let existingUser = await findUser(isEmail ? emailOrPhone : null, isPhone ? emailOrPhone : null);

//     if (existingUser) {
//       if (existingUser.otpVerified) {
//         return res.status(400).json({ message: "User already exists" });
//       }

//       if (currentTime < existingUser.otpExpires) {
//         return res.status(200).json({
//           message: "OTP has already been sent, please check your email/phone",
//         });
//       }

//       existingUser.otp = generateOtp();
//       existingUser.otpExpires = currentTime + 120000;
//       await existingUser.save();

//       const otpSent = isEmail
//         ? await sendOtp(emailOrPhone, existingUser.otp)
//         : await sendAppOtp(emailOrPhone, existingUser.otp);

//       if (!otpSent) {
//         return res.status(500).json({ message: "Failed to send OTP. Please try again." });
//       }
//       return res.status(200).json({ message: "New OTP sent for registration" });
//     }

//     const newUser = new User({
//       username: await generateUniqueUsername(),
//       email: isEmail ? emailOrPhone : undefined,
//       phone: isPhone ? emailOrPhone : undefined,
//       otp: generateOtp(),
//       otpVerified: false,
//       joinedOn: currentTime,
//       otpExpires: currentTime + 120000,
//     });
//     await newUser.save();

//     const otpSent = isEmail
//       ? await sendOtp(emailOrPhone, newUser.otp)
//       : await sendAppOtp(emailOrPhone, newUser.otp);

//     if (!otpSent) {
//       return res.status(500).json({ message: "Failed to send OTP. Please try again." });
//     }

//     res.status(200).json({ message: "OTP sent for registration" });
//   } catch (error) {
//     console.error("Error in registerOtp:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.socialRegister = async (req, res) => {
//   try {
//     const { name, email } = req.body;

//     if (!name || !email) {
//       return res.status(400).json({ message: "Name and email are required" });
//     }

//     if (!validateEmail(email)) {
//       return res.status(400).json({ message: "Invalid email format" });
//     }

//     let user = await User.findOne({ email });
//     if (user && user.otpVerified) {
//       return res.status(200).json({ message: "User already registered" });
//     }

//     const username = await generateUniqueUsername(name);

//     user = await User.create({ name, email, username, joinedOn: Date.now() });

//     res.status(201).json({
//       message: "User registered successfully",
//       user: {
//         _id: user._id,
//         name: user.name,
//         email: user.email,
//         username: user.username,
//       },
//     });
//   } catch (error) {
//     console.error("Error in socialRegister:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };



// exports.verifyLoginOtp = async (req, res) => {
//   try {
//     const { emailOrPhone, otp } = req.body;

//     if (!emailOrPhone || !otp) {
//       return res.status(400).json({ message: "Email/phone and OTP are required" });
//     }

//     const isEmail = validateEmail(emailOrPhone);
//     const isPhone = validatePhone(emailOrPhone);

//     if (!isEmail && !isPhone) {
//       return res.status(400).json({ message: "Invalid email or phone number" });
//     }

//     const user = await findUser(isEmail ? emailOrPhone : null, isPhone ? emailOrPhone : null);

//     if (!user) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     if (user.otp !== otp) {
//       return res.status(400).json({ message: "Invalid OTP" });
//     }

//     if (user.otpExpires < Date.now()) {
//       return res.status(400).json({ message: "OTP has expired" });
//     }

//     user.otp = undefined;
//     user.otpExpires = undefined;
//     await user.save();

//     const token = generateToken(user._id);

//     res.status(200).json({
//       message: "User login successful",
//       token,
//       user: {
//         _id: user._id,
//         email: user.email,
//         phone: user.phone,
//         username: user.username,
//       },
//     });
//   } catch (error) {
//     console.error("Error in verifyOtp:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.verifyRegisterOtp = async (req, res) => {
//   try {
//     const { emailOrPhone, otp } = req.body;

//     if (!emailOrPhone || !otp) {
//       return res.status(400).json({ message: "Email/phone and OTP are required" });
//     }

//     const isEmail = validateEmail(emailOrPhone);
//     const isPhone = validatePhone(emailOrPhone);

//     if (!isEmail && !isPhone) {
//       return res.status(400).json({ message: "Invalid email or phone number" });
//     }

//     const user = await findUser(isEmail ? emailOrPhone : null, isPhone ? emailOrPhone : null);

//     if (!user) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     if (user.otp !== otp) {
//       return res.status(400).json({ message: "Invalid OTP" });
//     }

//     if (user.otpExpires < Date.now()) {
//       return res.status(400).json({ message: "OTP has expired" });
//     }

//     user.otp = undefined;
//     user.otpExpires = undefined;
//     user.otpVerified = true;
//     await user.save();

//     res.status(200).json({
//       message: "OTP verified successfully",
//       user: {
//         _id: user._id,
//         email: user.email,
//         phone: user.phone,
//         username: user.username,
//       },
//     });
//   } catch (error) {
//     console.error("Error in verifyOtp:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };





// exports.updateUserDetails = async (req, res) => {
//   const { userId } = req.params;
//   const updates = req.body;

//   try {
//     const user = await User.findById(userId);
//     if (!user) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     // Check if username is being updated and if it already exists
//     if (updates.username && updates.username !== user.username) {
//       const existingUser = await User.findOne({ 
//         username: updates.username,
//         _id: { $ne: userId } // Exclude current user from search
//       });
      
//       if (existingUser) {
//         return res.status(400).json({ 
//           message: "Username already exists, please try with another username",
//           field: "username" 
//         });
//       }
//     }

//     const updatedUser = await User.findByIdAndUpdate(userId, updates, {
//       new: true,
//       runValidators: true,
//     });

//     const token = generateToken(userId);

//     res.status(200).json({
//       message: "Details updated successfully",
//       token,
//       user: updatedUser,
//     });
//   } catch (error) {
//     console.error("Error updating profile:", error);
    
//     // Handle MongoDB duplicate key error
//     if (error.code === 11000) {
//       const field = Object.keys(error.keyPattern)[0];
//       return res.status(400).json({ 
//         message: `${field} already exists, please try with another ${field}`,
//         field: field 
//       });
//     }
    
//     res.status(500).json({ message: "Failed to update profile", error });
//   }
// };


// exports.checkUserVerified = async (req, res) => {
//   try {
//     const userId = req.user._id;

//     const user = await User.findById(userId);
//     if (!user) {
//       return res.status(404).json({ success: false, message: "User not found." });
//     }

//     if (user.otpVerified) {
//       return res.status(200).json({ success: true, verified: true, user: user });
//     } else {
//       return res.status(200).json({ success: true, verified: false, user: user });
//     }
//   } catch (error) {
//     console.log("Error for verify.......", error);
//     return res.status(500).json({ success: false, message: "Internal server error", error: error.message });
//   }
// };


// exports.getUserDetails = async (req, res) => {
//   try {
//     const userId = req.params?.Id;

//     const user = await User.findById(userId);
//     if (!user) {
//       return res.status(404).json({ success: false, message: "User not found." });
//     }

//     if (user.otpVerified) {
//       return res.status(200).json({ success: true, verified: true, user: user });
//     } else {
//       return res.status(200).json({ success: true, verified: false, user: user });
//     }
//   } catch (error) {
//     console.log("Error for verify.......", error);
//     return res.status(500).json({ success: false, message: "Internal server error", error: error.message });
//   }
// };










require("dotenv").config();
const User = require("../models/user");
const jwt = require("jsonwebtoken");
const otpGenerator = require("otp-generator");
const nodemailer = require("nodemailer");
const { validateEmail, validatePhone } = require("../utils/authInputValidation");
const axios = require("axios");
const { uploadFile } = require("./uploadController");
const Counter = require("../models/counter");

const twilio = require("twilio");

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

const sendTwilioOtp = async (fullPhone, otp) => {
  try {
    console.log("Sending Twilio OTP to:", fullPhone);

    const message = await client.messages.create({
      body: `Your KUKU OTP is ${otp}. Valid for 2 minutes.`,
      messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID,
      from: process.env.TWILIO_ALPHA_SENDER || "KUKUAE",
      to: fullPhone,
    });
    console.log("OTP Sent successfully, SID:", message.sid);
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
  if (email) return await User.findOne({ email });
  else if (phone) return await User.findOne({ phone });
  return null;
};

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: true,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const sendOtp = async (recipient, otp) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: recipient,
      subject: "Your OTP Code",
      text: `Your OTP is ${otp}. It is valid for 5 minutes.`,
      html: `<p>Your OTP is <strong>${otp}</strong>. It is valid for 5 minutes.</p>`,
    });
    return true;
  } catch (error) {
    console.error("Error sending OTP:", error);
    return false;
  }
};

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const generateUniqueUsername = async () => {
  try {
    // Get all existing kuku usernames
    const existingUsers = await User.find(
      { username: { $regex: /^kuku\d+$/ } },
      { username: 1, _id: 0 }
    ).lean();

    // If no users exist, start from 1
    if (existingUsers.length === 0) {
      console.log("Generated username: kuku1");
      return "kuku1";
    }

    // Extract all numbers
    const existingNumbers = existingUsers
      .map(u => {
        const match = u.username.match(/^kuku(\d+)$/);
        return match ? parseInt(match[1], 10) : null;
      })
      .filter(n => n !== null)
      .sort((a, b) => a - b);

    // Find first gap or use max + 1
    let nextNumber = 1;
    for (let num of existingNumbers) {
      if (num === nextNumber) {
        nextNumber++;
      } else if (num > nextNumber) {
        // Found a gap
        break;
      }
    }

    const username = `kuku${nextNumber}`;
    console.log("Generated username:", username);
    return username;

  } catch (error) {
    console.error("Error generating username:", error);
    // Fallback to timestamp
    return `kuku${Date.now()}`;
  }
};

const generateOtp = () => {
  return otpGenerator.generate(6, {
    upperCaseAlphabets: false,
    lowerCaseAlphabets: false,
    specialChars: false,
  });
};

exports.loginOtp = async (req, res) => {
  try {
    const { emailOrPhone } = req.body;
    if (!emailOrPhone) return res.status(400).json({ message: "Email or phone number is required" });

    console.log("Received loginOtp request:", { emailOrPhone });

    const isEmail = validateEmail(emailOrPhone);
    const isPhone = validatePhone(emailOrPhone); // Local UAE validation

    if (!isEmail && !isPhone) {
      return res.status(400).json({
        message: `Invalid email or UAE phone number. Expected: email or 9-digit number starting with 5 (e.g., 543781819)`,
      });
    }

    const fullPhone = isPhone ? `971${emailOrPhone}` : null;
    const user = await findUser(isEmail ? emailOrPhone : null, fullPhone);
    if (!user) return res.status(404).json({ message: "User not found, please register" });

    const currentTime = Date.now();
    if (user.otpExpires && currentTime < user.otpExpires) {
      return res.status(200).json({
        message: "OTP has already been sent, please check your email/phone",
        otpExpires: user.otpExpires,
        otpSent: true,
      });
    }

    const otp = generateOtp();
    let otpSent;
    if (isEmail) {
      console.log("Sending email OTP to:", emailOrPhone);
      otpSent = await sendOtp(emailOrPhone, otp);
    } else {
      console.log("Sending Twilio OTP to:", fullPhone);
      otpSent = await sendTwilioOtp(fullPhone, otp);
    }

    if (!otpSent) return res.status(500).json({ message: "Failed to send OTP. Please try again." });

    user.otp = otp;
    user.otpExpires = currentTime + 120000;
    await user.save();

    console.log("OTP sent successfully for:", emailOrPhone);
    res.status(200).json({ message: "OTP sent successfully", otpExpires: currentTime + 120000, otpSent: true });
  } catch (error) {
    console.error("Error in loginOtp:", { message: error.message, stack: error.stack });
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.socialLogin = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });
    if (!validateEmail(email)) return res.status(400).json({ message: "Invalid email format" });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const token = generateToken(user._id);
    res.status(200).json({
      message: "User login successful",
      token,
      user: { _id: user._id, name: user.name, email: user.email, username: user.username },
    });
  } catch (error) {
    console.error("Error in socialLogin:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};



// exports.registerOtp = async (req, res) => {
//   try {
//     const { emailOrPhone } = req.body;
//     if (!emailOrPhone) return res.status(400).json({ message: "Email or phone number is required" });

//     const isEmail = validateEmail(emailOrPhone);
//     const isPhone = validatePhone(emailOrPhone);

//     if (!isEmail && !isPhone) {
//       return res.status(400).json({
//         message: `Invalid email or UAE phone number. Expected: email or 9-digit number starting with 5`,
//       });
//     }

//     let existingUser = null;

//     if (isEmail) {
//       existingUser = await User.findOne({ email: emailOrPhone });
//     } else if (isPhone) {
//       existingUser = await User.findOne({ phone: `+971${emailOrPhone}` });
//     }

//     const currentTime = Date.now();

//     // Agar user already exists
//     if (existingUser) {
//       if (existingUser.otpVerified) {
//         return res.status(400).json({ message: "User already exists" });
//       }
//       if (currentTime < existingUser.otpExpires) {
//         return res.status(200).json({
//           message: "OTP already sent recently",
//           otpExpires: existingUser.otpExpires,
//           otpSent: true,
//         });
//       }

//       // Resend OTP
//       existingUser.otp = generateOtp();
//       existingUser.otpExpires = currentTime + 120000;
//       await existingUser.save();

//       const otpSent = isEmail
//         ? await sendOtp(emailOrPhone, existingUser.otp)
//         : await sendTwilioOtp(`+971${emailOrPhone}`, existingUser.otp);

//       if (!otpSent) return res.status(500).json({ message: "Failed to send OTP" });

//       return res.status(200).json({
//         message: "New OTP sent",
//         otpExpires: existingUser.otpExpires,
//         otpSent: true,
//       });
//     }

//     // Naya user banao
//     const newUser = new User({
//       username: await generateUniqueUsername(),
//       email: isEmail ? emailOrPhone : undefined,
//       phone: isPhone ? `+971${emailOrPhone}` : undefined,
//       otp: generateOtp(),
//       otpVerified: false,
//       joinedOn: currentTime,
//       otpExpires: currentTime + 120000,
//     });

//     await newUser.save();

//     const otpSent = isEmail
//       ? await sendOtp(emailOrPhone, newUser.otp)
//       : await sendTwilioOtp(`+971${emailOrPhone}`, newUser.otp);

//     if (!otpSent) {
//       await User.deleteOne({ _id: newUser._id }); // rollback
//       return res.status(500).json({ message: "Failed to send OTP" });
//     }

//     res.status(200).json({
//       message: "OTP sent successfully",
//       otpExpires: currentTime + 120000,
//       otpSent: true,
//     });
//   } catch (error) {
//     console.error("Error in registerOtp:", error);
//     res.status(500).json({ message: "Internal server error", error: error.message });
//   }
// };


exports.registerOtp = async (req, res) => {
  try {
    const { emailOrPhone } = req.body;
    if (!emailOrPhone) return res.status(400).json({ message: "Email or phone number is required" });

    const isEmail = validateEmail(emailOrPhone);
    const isPhone = validatePhone(emailOrPhone);

    if (!isEmail && !isPhone) {
      return res.status(400).json({
        message: `Invalid email or UAE phone number. Expected: email or 9-digit number starting with 5`,
      });
    }

    let existingUser = null;

    if (isEmail) {
      existingUser = await User.findOne({ email: emailOrPhone });
    } else if (isPhone) {
      existingUser = await User.findOne({ phone: `971${emailOrPhone}` });
    }

    const currentTime = Date.now();

    if (existingUser) {
      if (existingUser.otpVerified) {
        return res.status(400).json({ message: "User already exists" });
      }
      if (currentTime < existingUser.otpExpires) {
        return res.status(200).json({
          message: "OTP already sent recently",
          otpExpires: existingUser.otpExpires,
          otpSent: true,
        });
      }

      existingUser.otp = generateOtp();
      existingUser.otpExpires = currentTime + 120000;
      await existingUser.save();

      const otpSent = isEmail
        ? await sendOtp(emailOrPhone, existingUser.otp)
        : await sendTwilioOtp(`971${emailOrPhone}`, existingUser.otp);

      if (!otpSent) return res.status(500).json({ message: "Failed to send OTP" });

      return res.status(200).json({
        message: "New OTP sent",
        otpExpires: existingUser.otpExpires,
        otpSent: true,
      });
    }

    // ✅ Simple user creation - no retry needed with atomic counter
    const newUser = new User({
      username: await generateUniqueUsername(),
      email: isEmail ? emailOrPhone : undefined,
      phone: isPhone ? `971${emailOrPhone}` : undefined,
      otp: generateOtp(),
      otpVerified: false,
      joinedOn: currentTime,
      otpExpires: currentTime + 120000,
    });

    await newUser.save();

    const otpSent = isEmail
      ? await sendOtp(emailOrPhone, newUser.otp)
      : await sendTwilioOtp(`971${emailOrPhone}`, newUser.otp);

    if (!otpSent) {
      await User.deleteOne({ _id: newUser._id });
      return res.status(500).json({ message: "Failed to send OTP" });
    }

    res.status(200).json({
      message: "OTP sent successfully",
      otpExpires: currentTime + 120000,
      otpSent: true,
    });
  } catch (error) {
    console.error("Error in registerOtp:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


exports.socialRegister = async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) return res.status(400).json({ message: "Name and email are required" });
    if (!validateEmail(email)) return res.status(400).json({ message: "Invalid email format" });

    let user = await User.findOne({ email });
    if (user && user.otpVerified) return res.status(200).json({ message: "User already registered" });

    const username = await generateUniqueUsername(name);
    user = await User.create({ name, email, username, joinedOn: Date.now() });
    res.status(201).json({
      message: "User registered successfully",
      user: { _id: user._id, name: user.name, email: user.email, username: user.username },
    });
  } catch (error) {
    console.error("Error in socialRegister:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.googleLogin = async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });
    if (!validateEmail(email)) return res.status(400).json({ message: "Invalid email" });
    
    let user = await User.findOne({ email });
    console.log(`🔵 googleLogin: User ${user ? 'exists' : 'new'} for ${email}, complete: ${user?.isProfileComplete || false}`);
    
    if (!user) {
      const username = await generateUniqueUsername();
      user = new User({
        name: name || email.split("@")[0],
        email,
        username,
        otpVerified: true,
        joinedOn: Date.now(),
        isProfileComplete: false,
      });
      await user.save();
      const token = generateToken(user._id);
      return res.status(201).json({
        message: "User registered successfully",
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          username: user.username,
          isProfileComplete: false,
        },
        redirectTo: "/account",
      });
    }
    if (!user.isProfileComplete) {
      const token = generateToken(user._id);
      return res.status(200).json({
        message: "Login successful, complete your profile",
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          username: user.username,
          isProfileComplete: false,
        },
        redirectTo: "/account",
      });
    }
    const token = generateToken(user._id);
    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        isProfileComplete: true,
      },
      redirectTo: "/",
    });
  } catch (error) {
    console.error("Error in googleLogin:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.googleRegister = async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });
    if (!validateEmail(email)) return res.status(400).json({ message: "Invalid email" });
    
    let user = await User.findOne({ email });
    console.log(`🔵 googleRegister: User ${user ? 'exists' : 'new'} for ${email}, complete: ${user?.isProfileComplete || false}`);
    
    if (!user) {
      const username = await generateUniqueUsername();
      user = new User({
        name: name || email.split("@")[0],
        email,
        username,
        otpVerified: true,
        joinedOn: Date.now(),
        isProfileComplete: false,
      });
      await user.save();
      const token = generateToken(user._id);
      return res.status(201).json({
        message: "User registered successfully",
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          username: user.username,
          isProfileComplete: false,
        },
        redirectTo: "/account",
      });
    }
    // Existing user: login but force redirect to /account (registration context)
    if (!user.isProfileComplete) {
      const token = generateToken(user._id);
      return res.status(200).json({
        message: "Login successful, complete your profile",
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          username: user.username,
          isProfileComplete: false,
        },
        redirectTo: "/account",
      });
    }
    // Complete profile: still force /account for registration flow
    const token = generateToken(user._id);
    res.status(200).json({
      message: "Login successful, complete your profile to continue",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        isProfileComplete: true,
      },
      redirectTo: "/account",
    });
  } catch (error) {
    console.error("Error in googleRegister:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.verifyLoginOtp = async (req, res) => {
  try {
    const { emailOrPhone, otp } = req.body;
    if (!emailOrPhone || !otp) return res.status(400).json({ message: "Email/phone and OTP are required" });

    const isEmail = validateEmail(emailOrPhone);
    const isPhone = validatePhone(emailOrPhone);

    if (!isEmail && !isPhone) return res.status(400).json({ message: "Invalid email or phone number" });

    const fullPhone = isPhone ? `971${emailOrPhone}` : null;
    const user = await findUser(isEmail ? emailOrPhone : null, fullPhone);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.otpVerified) return res.status(400).json({ message: "User not verified, please register first" });
    if (user.otp !== otp) return res.status(400).json({ message: "Invalid OTP" });
    if (user.otpExpires < Date.now()) return res.status(400).json({ message: "OTP has expired" });

    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    const token = generateToken(user._id);
    res.status(200).json({
      message: "User login successful",
      token,
      user: { _id: user._id, email: user.email, phone: user.phone, username: user.username, isProfileComplete: user.isProfileComplete },
    });
  } catch (error) {
    console.error("Error in verifyLoginOtp:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// exports.verifyRegisterOtp = async (req, res) => {
//   try {
//     const { emailOrPhone, otp } = req.body;
//     if (!emailOrPhone || !otp) return res.status(400).json({ message: "Email/phone and OTP are required" });

//     const isEmail = validateEmail(emailOrPhone);
//     const isPhone = validatePhone(emailOrPhone);

//     if (!isEmail && !isPhone) return res.status(400).json({ message: "Invalid email or phone number" });

//     const fullPhone = isPhone ? `+971${emailOrPhone}` : null;
//     const user = await findUser(isEmail ? emailOrPhone : null, fullPhone);
//     if (!user) return res.status(404).json({ message: "User not found" });
//     if (user.otp !== otp) return res.status(400).json({ message: "Invalid OTP" });
//     if (user.otpExpires < Date.now()) return res.status(400).json({ message: "OTP has expired" });

//     user.otp = undefined;
//     user.otpExpires = undefined;
//     user.otpVerified = true;
//     await user.save();

//     res.status(200).json({
//       message: "OTP verified successfully",
//       user: { _id: user._id, email: user.email, phone: user.phone, username: user.username, isProfileComplete: user.isProfileComplete },
//     });
//   } catch (error) {
//     console.error("Error in verifyRegisterOtp:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.updateUserDetails = async (req, res) => {
//   const { userId } = req.params;
//   const updates = req.body;
//   try {
//     const user = await User.findById(userId);
//     if (!user) return res.status(404).json({ message: "User not found" });

//     if (updates.username && updates.username !== user.username) {
//       const existingUser = await User.findOne({ username: updates.username, _id: { $ne: userId } });
//       if (existingUser) return res.status(400).json({ message: "Username already exists, please try with another username", field: "username" });
//     }

//     const updatedUser = await User.findByIdAndUpdate(userId, updates, { new: true, runValidators: true });
//     const token = generateToken(userId);
//     res.status(200).json({ message: "Details updated successfully", token, user: updatedUser });
//   } catch (error) {
//     console.error("Error updating profile:", error);
//     if (error.code === 11000) {
//       const field = Object.keys(error.keyPattern)[0];
//       return res.status(400).json({ message: `${field} already exists, please try with another ${field}`, field });
//     }
//     res.status(500).json({ message: "Failed to update profile", error });
//   }
// };


exports.verifyRegisterOtp = async (req, res) => {
  try {
    const { emailOrPhone, otp } = req.body;
    if (!emailOrPhone || !otp) return res.status(400).json({ message: "Email/phone and OTP are required" });

    const isEmail = validateEmail(emailOrPhone);
    const isPhone = validatePhone(emailOrPhone);

    if (!isEmail && !isPhone) return res.status(400).json({ message: "Invalid email or phone number" });

    const fullPhone = isPhone ? `971${emailOrPhone}` : null;
    const user = await findUser(isEmail ? emailOrPhone : null, fullPhone);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.otp !== otp) return res.status(400).json({ message: "Invalid OTP" });
    if (user.otpExpires < Date.now()) return res.status(400).json({ message: "OTP has expired" });

    user.otp = undefined;
    user.otpExpires = undefined;
    user.otpVerified = true;
    await user.save();

    // ✅ FIXED: Generate token after successful verification (like login)
    const token = generateToken(user._id);

    res.status(200).json({
      message: "OTP verified successfully",
      token,  // Now included – thunk will set cookie properly
      user: { 
        _id: user._id, 
        email: user.email, 
        phone: user.phone, 
        username: user.username,
        isProfileComplete: user.isProfileComplete  // For consistency
      },
    });
  } catch (error) {
    console.error("Error in verifyRegisterOtp:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.updateUserDetails = async (req, res) => {
  const { userId } = req.params;
  const updates = req.body;

  if (req.user._id.toString() !== userId) {
    return res.status(403).json({ message: "Unauthorized: Cannot update this user" });
  }

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Basic validation (same as before)
    const requiredFields = ['name', 'username', 'phone'];
    for (let field of requiredFields) {
      if (!updates[field] || updates[field].trim() === '') {
        return res.status(400).json({ message: `${field} is required`, field });
      }
    }

    if (updates.username && updates.username !== user.username) {
      const existingUser = await User.findOne({ 
        username: updates.username, 
        _id: { $ne: userId } 
      });
      if (existingUser) {
        return res.status(400).json({ 
          message: "Username already exists, please try with another username", 
          field: "username" 
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId, 
      { 
        ...updates,
        isProfileComplete: true,
      }, 
      { new: true, runValidators: true }
    );

    const token = generateToken(updatedUser._id);

    console.log(`✅ Profile updated for user ${userId}, now complete: true`);

    // Sanitize (same)
    const safeUser = {
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      username: updatedUser.username,
      phone: updatedUser.phone,
      description: updatedUser.description,
      location: updatedUser.location,
      anonymous: updatedUser.anonymous,
      isProfileComplete: updatedUser.isProfileComplete,
    };

    res.status(200).json({ 
      message: "Details updated successfully", 
      token, 
      user: safeUser 
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({ 
        message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists, please try another`, 
        field 
      });
    }
    if (error.name === 'ValidationError') {
      const field = Object.keys(error.errors)[0];
      return res.status(400).json({ 
        message: error.errors[field].message, 
        field 
      });
    }
    res.status(500).json({ message: "Failed to update profile" });
  }
};

exports.checkUserVerified = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    res.status(200).json({ success: true, verified: user.otpVerified, user });
  } catch (error) {
    console.log("Error for verify.......", error);
    res.status(500).json({ success: false, message: "Internal server error", error: error.message });
  }
};

exports.getUserDetails = async (req, res) => {
  try {
    const userId = req.params?.Id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    res.status(200).json({ success: true, verified: user.otpVerified, user });
  } catch (error) {
    console.log("Error for verify.......", error);
    res.status(500).json({ success: false, message: "Internal server error", error: error.message });
  }
};