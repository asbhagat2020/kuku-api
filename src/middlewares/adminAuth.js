// const jwt = require("jsonwebtoken");
// const Admin = require("../models/admin");

// const adminauth = async (req, res, next) => {
//   try {
//     const authHeader = req.headers["authorization"];
//     const token = authHeader?.startsWith("Bearer ")
//       ? authHeader.split(" ")[1]
//       : authHeader;

//     if (!token) {
//       return res.status(401).json({
//         error: true,
//         message: "Authentication token missing",
//         auth: false,
//       });
//     }

//     let decoded;
//     try {
//       decoded = jwt.verify(token, process.env.JWT_SECRET); 
//     } catch (err) {
//       return res.status(401).json({
//         error: true,
//         message: "Invalid or expired token",
//         auth: false,
//       });
//     }

//     // Find Admin
//     const admin = await Admin.findById(decoded.id);
//     if (!admin) {
//       return res.status(404).json({
//         error: true,
//         message: "Admin not found",
//         auth: false,
//       });
//     }

//     req.admin = admin;
//     req.token = token;
//     next();
//   } catch (error) {
//     console.error("Error in auth middleware:", error);
//     res.status(500).json({
//       error: true,
//       message: "Internal server error",
//       auth: false,
//     });
//   }
// };


  

// module.exports = { adminauth };





const jwt = require("jsonwebtoken");
const Admin = require("../models/admin");

const adminauth = async (req, res, next) => {
  try {
    // 1️⃣ Get token from header
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (!token) {
      return res.status(401).json({
        error: true,
        message: "Authentication token missing",
        auth: false,
      });
    }

    // 2️⃣ Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        error: true,
        message: "Invalid or expired token",
        auth: false,
      });
    }

    // 3️⃣ FIX: Read admin id correctly from token
    const adminId = decoded._id || decoded.id;

    if (!adminId) {
      return res.status(401).json({
        error: true,
        message: "Invalid token payload",
        auth: false,
      });
    }

    // 4️⃣ Find admin in DB
    const admin = await Admin.findById(adminId);

    if (!admin) {
      return res.status(404).json({
        error: true,
        message: "Admin not found",
        auth: false,
      });
    }

    // 5️⃣ Attach admin to request
    req.admin = admin;
    req.token = token;

    next();
  } catch (error) {
    console.error("Error in admin auth middleware:", error);
    return res.status(500).json({
      error: true,
      message: "Internal server error",
      auth: false,
    });
  }
};

module.exports = { adminauth };
