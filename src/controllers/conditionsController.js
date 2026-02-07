const Condition = require("../models/conditions");
const mongoose = require("mongoose");

// ✅ Create a Condition
exports.createCondition = async (req, res) => {
  try {
    const { conditionName, status } = req.body;

    if (!conditionName) {
      return res.status(400).json({ message: "Condition name is required." });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    // Check for duplicate condition
    const existingCondition = await Condition.findOne({ conditionName });
    if (existingCondition) {
      return res.status(400).json({ message: "Condition already exists." });
    }

    const condition = new Condition({ conditionName, status: status || "Active" });
    await condition.save();

    res.status(201).json({ condition, message: "Condition created successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create condition", error: error.message });
  }
};

// ✅ Get All Conditions
exports.getConditions = async (req, res) => {
  try {
    const conditions = await Condition.find().sort({ createdAt: -1 });

    res.status(200).json({ conditions, message: "Conditions fetched successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch conditions", error: error.message });
  }
};

// ✅ Update Condition
exports.updateCondition = async (req, res) => {
  try {
    const { conditionName, status } = req.body;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid condition ID." });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    const updatedCondition = await Condition.findByIdAndUpdate(
      id,
      { conditionName, status },
      { new: true, runValidators: true }
    );

    if (!updatedCondition) {
      return res.status(404).json({ message: "Condition not found." });
    }

    res.status(200).json({ condition: updatedCondition, message: "Condition updated successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update condition", error: error.message });
  }
};

// ✅ Delete Condition
exports.deleteCondition = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid condition ID." });
    }

    const deletedCondition = await Condition.findByIdAndDelete(id);

    if (!deletedCondition) {
      return res.status(404).json({ message: "Condition not found." });
    }

    res.status(200).json({ message: "Condition deleted successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete condition", error: error.message });
  }
};
