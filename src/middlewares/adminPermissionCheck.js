const jwt = require("jsonwebtoken");
const Admin = require("../models/admin");

const adminPermissionCheck = (requiredPermissions) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers["authorization"];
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

      // Find Admin
      const admin = await Admin.findById(decoded.id);
      if (!admin) {
        return res.status(404).json({
          error: true,
          message: "Admin not found",
          auth: false,
        });
      }
      const permissions = admin.permissions;

      if (!Array.isArray(permissions)) {
        return res.status(400).json({
          error: true,
          message: "Invalid permissions format",
        });
      }
      
      
      const hasAllPermissions = requiredPermissions.every((perm) =>
        permissions.includes(perm)
      );

      if (!hasAllPermissions) {
        return res.status(403).json({
          error: true,
          message: "Permission denied: missing required permissions",
        });
      }

      next();
    } catch (error) {
      console.error("Error in permissions middleware:", error);
      res.status(500).json({
        error: true,
        message: "Internal server error",
      });
    }
  };
};

module.exports = { adminPermissionCheck };
