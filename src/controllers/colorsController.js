const Color = require("../models/colors");
const axios = require("axios");
const csvParser = require("csv-parser");


// Get all colors
exports.getColors = async (req, res) => {
  try {
    const colors = await Color.find();
    res.status(200).json(colors);
  } catch (error) {
    res.status(500).json({ message: "Error fetching colors", error });
  }
};

// Add a new color
exports.addColor = async (req, res) => {
  try {
    const { colorName, status } = req.body;

    if (!colorName) {
      return res.status(400).json({ message: "Color name is required." });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    // Check for duplicate brand
    const existingColor = await Color.findOne({ colorName });
    if (existingColor) {
      return res.status(400).json({ message: "Color already exists." });
    }

    const color = new Color({ colorName, status: status || "Active" });
    await color.save();

    res.status(201).json({ color, message: "Color created successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create color", error: error.message });
  }
};

// Edit a color
exports.editColor = async (req, res) => {
  try {
    const { id } = req.params;
    const { colorName, status } = req.body;
    const updatedColor = await Color.findByIdAndUpdate(
      id,
      { colorName, status },
      { new: true, runValidators: true }
    );
    if (!updatedColor) {
      return res.status(404).json({ message: "Color not found" });
    }
    res.status(200).json({ message: "Color updated successfully", updatedColor });
  } catch (error) {
    res.status(500).json({ message: "Error updating color", error });
  }
};

// Delete a color
exports.deleteColor = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedColor = await Color.findByIdAndDelete(id);
    if (!deletedColor) {
      return res.status(404).json({ message: "Color not found" });
    }
    res.status(200).json({ message: "Color deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting color", error });
  }
};




exports.uploadBulkColors = async (req, res) => {
  try {
    const { fileUrl } = req.body;
    if (!fileUrl) {
      return res.status(400).json({ message: "File URL is required." });
    }

    const results = [];
    const errors = [];

    // Download CSV from S3 URL
    const response = await axios.get(fileUrl, {
      responseType: "stream",
    });

    // Parse CSV stream
    response.data
      .pipe(csvParser())
      .on("data", (data) => {
        if (!data.colorName) {
          errors.push(`Row ${results.length + 1}: Color name is required.`);
        } else if (data.status && !["Active", "Inactive"].includes(data.status)) {
          errors.push(`Row ${results.length + 1}: Invalid status value.`);
        } else {
          results.push({
            colorName: data.colorName.trim(),
            status: data.status || "Active",
          });
        }
      })
      .on("end", async () => {
        if (errors.length > 0) {
          return res.status(400).json({
            message: "Some rows contain errors.",
            errors,
            validCount: results.length,
          });
        }

        try {
          // Check for duplicates
          const existingColors = await Color.find({
            colorName: { $in: results.map((item) => item.colorName) },
          });

          if (existingColors.length > 0) {
            const duplicateNames = existingColors.map((color) => color.colorName);
            return res.status(400).json({
              message: "Some colors already exist.",
              duplicates: duplicateNames,
            });
          }

          // Insert all valid colors
          await Color.insertMany(results, { ordered: false });
          res.status(201).json({
            message: "Colors uploaded successfully!",
            count: results.length,
          });
        } catch (error) {
          console.error("Bulk Upload Error:", error);
          res.status(500).json({
            message: "Failed to save colors.",
            error: error.message,
          });
        }
      })
      .on("error", (error) => {
        console.error("CSV Parse Error:", error);
        res.status(400).json({ message: "Invalid CSV format." });
      });
  } catch (error) {
    console.error("Bulk Upload Error:", error);
    res.status(500).json({
      message: "Failed to process CSV.",
      error: error.message,
    });
  }
};