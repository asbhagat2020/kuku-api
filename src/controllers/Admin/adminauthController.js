// require("dotenv").config();
// const Admin = require("../../models/admin");
// const jwt = require("jsonwebtoken");
// const otpGenerator = require("otp-generator");
// const nodemailer = require("nodemailer");
// const { validateEmail } = require("../../utils/authInputValidation");

// const transporter = nodemailer.createTransport({
//   service: "gmail",
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS,
//   },
// });

// const sendAdminOtp = async (recipient, otp) => {
//   try {
//     await transporter.sendMail({
//       from: process.env.EMAIL_USER,
//       to: recipient,
//       subject: "Your OTP Code",
//       text: `Your OTP is ${otp}. It is valid for 2 minutes.`,
//       html: `<p>Your OTP is <strong>${otp}</strong>. It is valid for 2 minutes.</p>`,
//     });
//     console.log("otp", otp);
//     return true;
//   } catch (error) {
//     console.error("Error sending OTP:", error);
//     return false;
//   }
// };

// const generateToken = (id) => {
//   return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" });
// };

// const generateAdminOtp = () => {
//   return otpGenerator.generate(6, {
//     upperCaseAlphabets: false,
//     lowerCaseAlphabets: false,
//     specialChars: false,
//   });
// };

// exports.superAdminCreation = async (req, res) => {
//   try {
//     const { name, email, phone } = req.body;

//     if (!name || !email) {
//       return res.status(400).json({ message: "Name and email are required" });
//     }

//     if (!validateEmail(email)) {
//       return res.status(400).json({ message: "Invalid email format" });
//     }

//     let admin = await Admin.findOne({
//       $or: [{ email }, { phone }],
//     });

//     if (admin) {
//       let conflictField = admin.email === email ? "email" : "phone";
//       return res.status(400).json({
//         message: `User already registered with this ${conflictField}`,
//       });
//     }

//     const defaultPermissions = [
//       "Dashboard",
//       "Admin",
//       "Users",
//       "Products",
//       "Services",
//       "Coupons",
//       "Categories",
//       "Orders",
//       "CancelledOrders",
//       "ReturnedOrders",
//       "Delivered",
//       "Outfordelivery",
//       "PackedOrders",
//       "QualityCheck",
//       "PickedOrders",
//       "PendingOrders",
//       "Charity",
//       "Renting",
//       "Kukit",
//       "Brands",
//       "Agents",
//       "Colors",
//       "Conditions",
//       "Sizes",
//       "homepagebanner",
//       "Listing",
//       "Buyers",
//       "Sellers",
//     ];

//     admin = await Admin.create({
//       name,
//       email,
//       phone,
//       superAdmin: true,
//       permissions: defaultPermissions,
//       joinedOn: Date.now(),
//     });

//     return res.status(200).json({
//       message: "Super Admin registered successfully",
//       admin: admin,
//     });
//   } catch (error) {
//     return res.status(500).send({ message: "Internal Server Error." });
//   }
// };

// exports.AdminRegister = async (req, res) => {
//   try {
//     const adminId = req.admin._id;
//     const superAdmin = await Admin.findById(adminId);

//     if (!superAdmin) {
//       return res.status(400).json({
//         message: "Admin not found",
//       });
//     }
//     if (!superAdmin.superAdmin) {
//       return res
//         .status(400)
//         .send({ message: "You are not authorized to create admin" });
//     }

//     const { name, email, phone } = req.body;

//     if (!name || !email) {
//       return res.status(400).json({ message: "Name and email are required" });
//     }

//     if (!validateEmail(email)) {
//       return res.status(400).json({ message: "Invalid email format" });
//     }

//     let admin = await Admin.findOne({
//       $or: [{ email }, { phone }],
//     });

//     if (admin) {
//       let conflictField = admin.email === email ? "email" : "phone";
//       return res.status(400).json({
//         message: `User already registered with this ${conflictField}`,
//       });
//     }

//     admin = await Admin.create({ ...req.body, joinedOn: Date.now() });
//     res.status(201).json({
//       message: "User registered successfully",
//       admin: admin,
//     });
//   } catch (error) {
//     console.error("Error in Registeration:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.AdminloginSendOtp = async (req, res) => {
//   try {
//     const { email } = req.body;

//     if (!email) {
//       return res.status(400).json({ message: "Email is required" });
//     }

//     if (!validateEmail(email)) {
//       return res.status(400).json({ message: "Invalid email address" });
//     }

//     const admin = await Admin.findOne({ email: email });
//     if (!admin) {
//       return res
//         .status(404)
//         .json({ message: "User not found, Please register" });
//     }

//     const currentTime = Date.now();
//     if (admin.otpExpires && currentTime < admin.otpExpires) {
//       return res.status(200).json({
//         message: "OTP has already been sent please check your mail",
//         otpExpires: admin.otpExpires,
//         otpSent: true,
//       });
//     }

//     const otp = generateAdminOtp();
//     const emailSent = await sendAdminOtp(email, otp);
//     if (!emailSent) {
//       return res
//         .status(500)
//         .json({ message: "Failed to send OTP. Please try again." });
//     }

//     admin.otp = otp;
//     admin.otpExpires = currentTime + 120000;
//     await admin.save();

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

// exports.AdminsocialLogin = async (req, res) => {
//   try {
//     const { email } = req.body;

//     if (!email) {
//       return res.status(400).json({ message: "Email is required" });
//     }

//     if (!validateEmail(email)) {
//       return res.status(400).json({ message: "Invalid email format" });
//     }

//     const admin = await Admin.findOne({ email });
//     if (!admin) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     const token = generateToken(admin._id);

//     res.status(200).json({
//       message: "User login successful",
//       token,
//       admin: {
//         _id: admin._id,
//         name: admin.name,
//         email: admin.email,
//       },
//     });
//   } catch (error) {
//     console.error("Error in socialLogin:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.verifyAdminLoginOtp = async (req, res) => {
//   try {
//     const { email, otp } = req.body;

//     if (!email || !otp) {
//       return res.status(400).json({ message: "Email and OTP are required" });
//     }

//     if (!validateEmail(email)) {
//       return res.status(400).json({ message: "Invalid email format" });
//     }

//     const admin = await Admin.findOne({ email });
//     console.log(admin);
//     if (!admin) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     if (admin.otp !== +otp) {
//       console.log(admin.otp, otp);
//       return res.status(400).json({ message: "Invalid OTP" });
//     }

//     if (admin.otpExpires < Date.now()) {
//       return res.status(400).json({ message: "OTP has expired" });
//     }

//     admin.otp = undefined;
//     admin.otpExpires = undefined;
//     await admin.save();

//     const token = generateToken(admin._id);
//     console.log("token", token);
//     res.status(200).json({
//       message: "User login successful",
//       token,
//       admin,
//     });
//   } catch (error) {
//     console.error("Error in verifyOtp:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.getAdmin = async (req, res) => {
//   try {
//     let admin = await Admin.find();
//     if (!admin.length) {
//       return res.status(200).json({ message: "No Users found" });
//     }
//     res.status(201).json({
//       message: "Admins fetched successfully",
//       admin: admin,
//     });
//   } catch (error) {
//     console.error("Cannot fetch data:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.getAdminPermission = async (req, res) => {
//   try {
//     const adminId = req.admin._id;
//     const admin = await Admin.findById(adminId);

//     if (!admin) {
//       return res.status(400).json({
//         message: "Admin not found",
//       });
//     }
//     return res.status(200).send(admin.permissions);
//   } catch (error) {
//     return res.status(500).send({ message: "Internal Server Error." });
//   }
// };

// exports.deleteAdmin = async (req, res) => {
//   try {
//     const adminId = req.admin._id;
//     const superAdmin = await Admin.findById(adminId);

//     if (!superAdmin) {
//       return res.status(400).json({
//         message: "Admin not found",
//       });
//     }
//     if (!superAdmin.superAdmin) {
//       return res
//         .status(400)
//         .send({ message: "You are not authorized to delete admin" });
//     }

//     let adminID = req.params.id;
//     let admin = await Admin.findOneAndDelete({ _id: adminID });
//     if (!admin) {
//       return res.status(200).json({ message: "No User found" });
//     }
//     res.status(201).json({
//       message: "User deleted successfully",
//     });
//   } catch (error) {
//     console.error("Error in Registration:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// exports.updateAdminDetails = async (req, res) => {
//   const adminId = req.admin._id;
//   const superAdmin = await Admin.findById(adminId);

//   if (!superAdmin) {
//     return res.status(400).json({
//       message: "Admin not found",
//     });
//   }
//   if (!superAdmin.superAdmin) {
//     return res
//       .status(400)
//       .send({ message: "You are not authorized to edit details" });
//   }

//   const { userId } = req.params;
//   const updates = req.body;

//   try {
//     const admin = await Admin.findById(userId);
//     if (!admin) {
//       return res.status(404).json({ message: "User not found" });
//     }
//     const updatedadmin = await Admin.findByIdAndUpdate(userId, updates, {
//       new: true,
//       runValidators: true,
//     });

//     res.status(200).json({
//       message: "Details updated successfully",
//       admin: updatedadmin,
//     });
//   } catch (error) {
//     console.error("Error updating profile:", error);
//     res.status(500).json({ message: "Failed to update profile", error });
//   }
// };








require("dotenv").config();
const Admin = require("../../models/admin");
const jwt = require("jsonwebtoken");
const otpGenerator = require("otp-generator");
const nodemailer = require("nodemailer");
const { validateEmail } = require("../../utils/authInputValidation");

// const transporter = nodemailer.createTransport({
//   service: "gmail",
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS,
//   },
// });

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: true, // true for 465, false for 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendAdminOtp = async (recipient, otp) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: recipient,
      subject: "Your OTP Code",
      text: `Your OTP is ${otp}. It is valid for 2 minutes.`,
      html: `<p>Your OTP is <strong>${otp}</strong>. It is valid for 2 minutes.</p>`,
    });
    console.log("otp", otp);
    return true;
  } catch (error) {
    console.error("Error sending OTP:", error);
    return false;
  }
};

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" });
};

const generateAdminOtp = () => {
  return otpGenerator.generate(6, {
    upperCaseAlphabets: false,
    lowerCaseAlphabets: false,
    specialChars: false,
  });
};



exports.superAdminCreation = async (req, res) => {
  try {
    const { name, email, phone } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    let admin = await Admin.findOne({
      $or: [{ email }, { phone }],
    });

    if (admin) {
      let conflictField = admin.email === email ? "email" : "phone";
      return res.status(400).json({
        message: `User already registered with this ${conflictField}`,
      });
    }

    const defaultPermissions = [
      "Dashboard",
      "Admin",
      "Users",
      "Products",
      "Kukuwarehouses",
      "UserSupport",
      "Services",
      "Coupons",
      "Categories",
      "Orders",
      "CancelledOrders",
      "ReturnedOrders",
      "Delivered",
      "Outfordelivery",
      "PackedOrders",
      "QualityCheck",
      "PickedOrders",
      "PendingOrders",
      "Charity",
      "Renting",
      "Kukit",
      "Brands",
      "Agents",
      "Colors",
      "Conditions",
      "Sizes",
      "homepagebanner",
      "Listing",
      "Buyers",
      "Sellers",
      "Customercare",
    ];

    admin = await Admin.create({
      name,
      email,
      phone,
      superAdmin: true,
      verified: true, // Added to set verified to true by default
       role: "super_admin",
      permissions: defaultPermissions,
      joinedOn: Date.now(),
    });

    return res.status(200).json({
      message: "Super Admin registered successfully",
      admin: admin,
    });
  } catch (error) {
    return res.status(500).send({ message: "Internal Server Error." });
  }
};




exports.AdminRegister = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const superAdmin = await Admin.findById(adminId);

    if (!superAdmin) {
      return res.status(400).json({
        message: "Admin not found",
      });
    }
    if (!superAdmin.superAdmin) {
      return res
        .status(400)
        .send({ message: "You are not authorized to create admin" });
    }

    const { name, email, phone, verified, hasAccess, permissions } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    let admin = await Admin.findOne({
      $or: [{ email }, { phone }],
    });

    if (admin) {
      let conflictField = admin.email === email ? "email" : "phone";
      return res.status(400).json({
        message: `User already registered with this ${conflictField}`,
      });
    }

    // Validation: hasAccess can only be true if verified is true
    if (hasAccess && !verified) {
      return res.status(400).json({
        message: "Cannot grant system access to an unverified admin",
      });
    }

    // Define all possible permissions
    const allPermissions = [
      "Dashboard",
      "Admin",
      "Users",
      "Products",
      "Kukuwarehouses",
      "UserSupport",
      "Services",
      "Coupons",
      "Categories",
      "Orders",
      "CancelledOrders",
      "ReturnedOrders",
      "Delivered",
      "Outfordelivery",
      "PackedOrders",
      "QualityCheck",
      "PickedOrders",
      "PendingOrders",
      "Charity",
      "Renting",
      "Kukit",
      "Brands",
      "Agents",
      "Colors",
      "Conditions",
      "Sizes",
      "homepagebanner",
      "Listing",
      "Buyers",
      "Sellers",
      "Customercare",
    ];

    // If hasAccess is true, set all permissions
    let finalPermissions = permissions || [];
    if (hasAccess) {
      finalPermissions = allPermissions;
    } else if (permissions && permissions.length > 0 && permissions.length < allPermissions.length) {
      // If partial permissions are provided, ensure hasAccess is false
      req.body.hasAccess = false;
    }

    admin = await Admin.create({
      ...req.body,
      permissions: finalPermissions,
      joinedOn: Date.now(),
    });

    res.status(201).json({
      message: "User registered successfully",
      admin: admin,
    });
  } catch (error) {
    console.error("Error in Registration:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.AdminloginSendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email address" });
    }

    const admin = await Admin.findOne({ email: email });
    if (!admin) {
      return res
        .status(404)
        .json({ message: "User not found, Please register" });
    }

    const currentTime = Date.now();
    if (admin.otpExpires && currentTime < admin.otpExpires) {
      return res.status(200).json({
        message: "OTP has already been sent please check your mail",
        otpExpires: admin.otpExpires,
        otpSent: true,
      });
    }

    const otp = generateAdminOtp();
    const emailSent = await sendAdminOtp(email, otp);
    if (!emailSent) {
      return res
        .status(500)
        .json({ message: "Failed to send OTP. Please try again." });
    }

    admin.otp = otp;
    admin.otpExpires = currentTime + 120000;
    await admin.save();

    res.status(200).json({
      message: "OTP sent successfully",
      otpExpires: currentTime + 120000,
      otpSent: true,
    });
  } catch (error) {
    console.error("Error in loginOtp:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.AdminsocialLogin = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(404).json({ message: "User not found" });
    }

    const token = generateToken(admin._id);

    res.status(200).json({
      message: "User login successful",
      token,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (error) {
    console.error("Error in socialLogin:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.verifyAdminLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const admin = await Admin.findOne({ email });
    console.log(admin);
    if (!admin) {
      return res.status(404).json({ message: "User not found" });
    }

    if (admin.otp !== +otp) {
      console.log(admin.otp, otp);
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (admin.otpExpires < Date.now()) {
      return res.status(400).json({ message: "OTP has expired" });
    }

    admin.otp = undefined;
    admin.otpExpires = undefined;
    await admin.save();

    const token = generateToken(admin._id);
    console.log("token", token);
    res.status(200).json({
      message: "User login successful",
      token,
      admin,
    });
  } catch (error) {
    console.error("Error in verifyOtp:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAdmin = async (req, res) => {
  try {
    let admin = await Admin.find();
    if (!admin.length) {
      return res.status(200).json({ message: "No Users found" });
    }
    res.status(201).json({
      message: "Admins fetched successfully",
      admin: admin,
    });
  } catch (error) {
    console.error("Cannot fetch data:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAdminPermission = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const admin = await Admin.findById(adminId);

    if (!admin) {
      return res.status(400).json({
        message: "Admin not found",
      });
    }
    return res.status(200).send({
      permissions: admin.permissions,
      superAdmin: admin.superAdmin,
    });
  } catch (error) {
    return res.status(500).send({ message: "Internal Server Error." });
  }
};

exports.deleteAdmin = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const superAdmin = await Admin.findById(adminId);

    if (!superAdmin) {
      return res.status(400).json({
        message: "Admin not found",
      });
    }
    if (!superAdmin.superAdmin) {
      return res
        .status(400)
        .send({ message: "You are not authorized to delete admin" });
    }

    let adminID = req.params.id;
    let admin = await Admin.findOneAndDelete({ _id: adminID });
    if (!admin) {
      return res.status(200).json({ message: "No User found" });
    }
    res.status(201).json({
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("Error in Registration:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};



exports.updateAdminDetails = async (req, res) => {
  const adminId = req.admin._id;
  const superAdmin = await Admin.findById(adminId);

  if (!superAdmin) {
    return res.status(400).json({
      message: "Admin not found",
    });
  }
  if (!superAdmin.superAdmin) {
    return res
      .status(400)
      .send({ message: "You are not authorized to edit details" });
  }

  const { userId } = req.params;
  const { verified, hasAccess, permissions } = req.body;

  try {
    const admin = await Admin.findById(userId);
    if (!admin) {
      return res.status(404).json({ message: "User not found" });
    }

    // Validation: hasAccess can only be true if verified is true
    if (hasAccess && !verified) {
      return res.status(400).json({
        message: "Cannot grant system access to an unverified admin",
      });
    }

    // Define all possible permissions
    const allPermissions = [
      "Dashboard",
      "Admin",
      "Users",
      "Products",
      "Kukuwarehouses",
      "UserSupport",
      "Services",
      "Coupons",
      "Categories",
      "Orders",
      "CancelledOrders",
      "ReturnedOrders",
      "Delivered",
      "Outfordelivery",
      "PackedOrders",
      "QualityCheck",
      "PickedOrders",
      "PendingOrders",
      "Charity",
      "Renting",
      "Kukit",
      "Brands",
      "Agents",
      "Colors",
      "Conditions",
      "Sizes",
      "homepagebanner",
      "Listing",
      "Buyers",
      "Sellers",
      "Customercare",
    ];

    // If hasAccess is true, set all permissions
    let finalPermissions = permissions || admin.permissions;
    if (hasAccess) {
      finalPermissions = allPermissions;
    } else if (permissions && permissions.length > 0 && permissions.length < allPermissions.length) {
      // If partial permissions are provided, ensure hasAccess is false
      req.body.hasAccess = false;
    }

    const updatedadmin = await Admin.findByIdAndUpdate(
      userId,
      { ...req.body, permissions: finalPermissions },
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      message: "Details updated successfully",
      admin: updatedadmin,
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ message: "Failed to update profile", error });
  }
};






exports.saveAdminFcmToken = async (req, res) => {
  try {
    const { token } = req.body;
    const adminId = req.admin?._id;

    console.log("🟢 Incoming FCM token request...");
    console.log("👉 Admin ID:", adminId);
    console.log("👉 Token:", token?.substring(0, 25) + "...");

    if (!adminId) {
      console.warn("⚠️ Admin ID missing — maybe adminauth middleware failed?");
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized: admin ID not found" });
    }

    if (!token) {
      console.warn("⚠️ FCM token missing from request body");
      return res
        .status(400)
        .json({ success: false, message: "FCM token is required" });
    }

    const updated = await Admin.findByIdAndUpdate(
      adminId,
      { fcmToken: token },
      { new: true }
    );

    if (updated) {
      console.log("✅ FCM token saved successfully for admin:", updated.email);
      return res.json({
        success: true,
        message: "Admin FCM token saved!",
        data: { adminId, email: updated.email },
      });
    } else {
      console.error("❌ Admin not found for ID:", adminId);
      return res
        .status(404)
        .json({ success: false, message: "Admin not found in database" });
    }
  } catch (err) {
    console.error("🔥 Error saving FCM token:", err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};