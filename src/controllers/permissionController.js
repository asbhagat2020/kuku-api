const Permission = require("../models/permission");

/**
 * Add a new permission.
 * @param {Object} req - Express request object.
 * @param {Object} res - Express response object.
 */
const addPermission = async (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ message: "Permission name is required." });
  }

  try {
    // Check if the permission already exists
    const existingPermission = await Permission.findOne({ name });
    if (existingPermission) {
      return res.status(409).json({ message: "Permission already exists." });
    }

    // Create and save the new permission
    const permission = new Permission({ name });
    await permission.save();

    return res.status(201).json({
      message: "Permission added successfully.",
      permission,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to add permission.",
      error: error.message,
    });
  }
};

module.exports = {
  addPermission,
};
