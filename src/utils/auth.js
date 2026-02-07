const jwt = require("jsonwebtoken");
const User = require("../models/user");

const verifyToken = async (token) => {
  try {
    if (!token || !token.startsWith("Bearer")) {
      throw new Error("Invalid token format");
    }

    const tokenString = token.split(" ")[1];
    const decoded = jwt.verify(tokenString, process.env.JWT_SECRET);
    
    // If we have email directly in token
    if (decoded.email) {
      return { email: decoded.email };
    }
    
    // If we have user ID, fetch the user to get email
    if (decoded.id) {
      const user = await User.findById(decoded.id);
      if (!user) {
        throw new Error("User not found");
      }
      if (!user.email) {
        throw new Error("User email not found");
      }
      return { email: user.email };
    }
    
    throw new Error("Neither email nor user ID found in token");
  } catch (error) {
    throw new Error(`Token verification failed: ${error.message}`);
  }
};

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ 
        success: false, 
        message: "No authorization token provided" 
      });
    }

    // Verify token and extract user data
    const decoded = await verifyToken(authHeader);
    
    // Set user data in request object
    req.user = {
      email: decoded.email
    };
    
    next();
  } catch (error) {
    console.error("Auth Middleware Error:", error);
    return res.status(403).json({ 
      success: false, 
      message: error.message 
    });
  }
};

module.exports = { verifyToken, authMiddleware };