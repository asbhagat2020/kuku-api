const Size = require("../models/sizes");
const mongoose = require("mongoose");
const csvParser = require("csv-parser");
const axios = require("axios");
const { Readable } = require("stream");

// ✅ Create a Size
exports.createSize = async (req, res) => {
  try {
    const { sizeName, status } = req.body;

    if (!sizeName) {
      return res.status(400).json({ message: "Size name is required." });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    // Check for duplicate size
    const existingSize = await Size.findOne({ sizeName });
    if (existingSize) {
      return res.status(400).json({ message: "Size already exists." });
    }

    const size = new Size({ sizeName, status: status || "Active" });
    await size.save();

    res.status(201).json({ size, message: "Size created successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create size", error: error.message });
  }
};

// ✅ Get All Sizes
exports.getSizes = async (req, res) => {
  try {
    const sizes = await Size.find().sort({ createdAt: -1 });

    res.status(200).json({ sizes, message: "Sizes fetched successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch sizes", error: error.message });
  }
};

// ✅ Update Size
exports.updateSize = async (req, res) => {
  try {
    const { sizeName, status } = req.body;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid size ID." });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    const updatedSize = await Size.findByIdAndUpdate(
      id,
      { sizeName, status },
      { new: true, runValidators: true }
    );

    if (!updatedSize) {
      return res.status(404).json({ message: "Size not found." });
    }

    res.status(200).json({ size: updatedSize, message: "Size updated successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update size", error: error.message });
  }
};

// ✅ Delete Size
exports.deleteSize = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid size ID." });
    }

    const deletedSize = await Size.findByIdAndDelete(id);

    if (!deletedSize) {
      return res.status(404).json({ message: "Size not found." });
    }

    res.status(200).json({ message: "Size deleted successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete size", error: error.message });
  }
};



exports.uploadBulkSizes = async (req, res) => {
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
        if (!data.sizeName) {
          errors.push(`Row ${results.length + 1}: Size name is required.`);
        } else if (data.status && !["Active", "Inactive"].includes(data.status)) {
          errors.push(`Row ${results.length + 1}: Invalid status value.`);
        } else {
          results.push({
            sizeName: data.sizeName.trim(),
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
          const existingSizes = await Size.find({
            sizeName: { $in: results.map((item) => item.sizeName) },
          });

          const duplicateNames = existingSizes.map((size) => size.sizeName);
          const validSizes = results.filter(
            (item) => !duplicateNames.includes(item.sizeName)
          );

          // If no valid sizes to insert
          if (validSizes.length === 0) {
            return res.status(400).json({
              message: "No new sizes to add. All sizes already exist.",
              duplicates: duplicateNames,
            });
          }

          // Insert valid sizes
          const insertedSizes = await Size.insertMany(validSizes, { ordered: false });

          // Prepare response
          const responseObj = {
            message: "Sizes processed successfully!",
            addedCount: insertedSizes.length,
          };
          if (duplicateNames.length > 0) {
            responseObj.duplicates = duplicateNames;
            responseObj.message += ` Skipped ${duplicateNames.length} duplicate sizes.`;
          }

          res.status(201).json(responseObj);
        } catch (error) {
          console.error("Bulk Upload Error:", error);
          res.status(500).json({
            message: "Failed to save sizes.",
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