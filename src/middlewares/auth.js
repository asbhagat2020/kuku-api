const jwt = require("jsonwebtoken");
const User = require("../models/user");

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;
    // console.log(token,"tooooooooken");
    if (!token) {
      return res.status(401).json({
        error: true,
        message: "Authentication token missing",
        auth: false,
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
      // console.log(decoded);
    } catch (err) {
      return res.status(401).json({
        error: err,
        message: "Invalid or expired token",
        auth: false,
      });
    }

    // Find user
    const user = await User.findById(decoded.id);
    // console.log(user,"user");
    if (!user) {
      return res.status(404).json({
        error: true,
        message: "User not found",
        auth: false,
      });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    console.error("Error in auth middleware:", error);
    res.status(500).json({
      error: true,
      message: "Internal server error",
      auth: false,
    });
  }
};

module.exports = { auth };
