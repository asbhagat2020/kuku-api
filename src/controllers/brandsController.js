const Brand = require("../models/brands");
const mongoose = require("mongoose");
const csvParser = require("csv-parser");
const axios = require("axios");
const { Readable } = require("stream");

// ✅ Create a Brand
exports.createBrand = async (req, res) => {
  try {
    const { brandName, status } = req.body;

    if (!brandName) {
      return res.status(400).json({ message: "Brand name is required." });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    // Check for duplicate brand
    const existingBrand = await Brand.findOne({ brandName });
    if (existingBrand) {
      return res.status(400).json({ message: "Brand already exists." });
    }

    const brand = new Brand({ brandName, status: status || "Active" });
    await brand.save();

    res.status(201).json({ brand, message: "Brand created successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create brand", error: error.message });
  }
};

// ✅ Get All Brands
exports.getBrands = async (req, res) => {
  try {
    const brands = await Brand.find().sort({ createdAt: -1 });

    res.status(200).json({ brands, message: "Brands fetched successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch brands", error: error.message });
  }
};

// ✅ Update Brand
exports.updateBrand = async (req, res) => {
  try {
    const { brandName, status } = req.body;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid brand ID." });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    const updatedBrand = await Brand.findByIdAndUpdate(
      id,
      { brandName, status },
      { new: true, runValidators: true }
    );

    if (!updatedBrand) {
      return res.status(404).json({ message: "Brand not found." });
    }

    res.status(200).json({ brand: updatedBrand, message: "Brand updated successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update brand", error: error.message });
  }
};

// ✅ Delete Brand
exports.deleteBrand = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid brand ID." });
    }

    const deletedBrand = await Brand.findByIdAndDelete(id);

    if (!deletedBrand) {
      return res.status(404).json({ message: "Brand not found." });
    }

    res.status(200).json({ message: "Brand deleted successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete brand", error: error.message });
  }
};



// exports.uploadBulkBrands = async (req, res) => {
//   try {
//     const { fileUrl } = req.body; // Expect fileUrl in JSON body
//     if (!fileUrl) {
//       return res.status(400).json({ message: "File URL is required." });
//     }

//     const results = [];
//     const errors = [];

//     // Download CSV from S3 URL
//     const response = await axios.get(fileUrl, {
//       responseType: "stream",
//     });

//     // Parse CSV stream
//     response.data
//       .pipe(csvParser())
//       .on("data", (data) => {
//         if (!data.brandName) {
//           errors.push(`Row ${results.length + 1}: Brand name is required.`);
//         } else if (data.status && !["Active", "Inactive"].includes(data.status)) {
//           errors.push(`Row ${results.length + 1}: Invalid status value.`);
//         } else {
//           results.push({
//             brandName: data.brandName.trim(),
//             status: data.status || "Active",
//           });
//         }
//       })
//       .on("end", async () => {
//         if (errors.length > 0) {
//           return res.status(400).json({
//             message: "Some rows contain errors.",
//             errors,
//             validCount: results.length,
//           });
//         }

//         try {
//           // Check for duplicates
//           const existingBrands = await Brand.find({
//             brandName: { $in: results.map((item) => item.brandName) },
//           });

//           if (existingBrands.length > 0) {
//             const duplicateNames = existingBrands.map((brand) => brand.brandName);
//             return res.status(400).json({
//               message: "Some brands already exist.",
//               duplicates: duplicateNames,
//             });
//           }

//           // Insert all valid brands
//           await Brand.insertMany(results, { ordered: false });
//           res.status(201).json({
//             message: "Brands uploaded successfully!",
//             count: results.length,
//           });
//         } catch (error) {
//           console.error("Bulk Upload Error:", error);
//           res.status(500).json({
//             message: "Failed to save brands.",
//             error: error.message,
//           });
//         }
//       })
//       .on("error", (error) => {
//         console.error("CSV Parse Error:", error);
//         res.status(400).json({ message: "Invalid CSV format." });
//       });
//   } catch (error) {
//     console.error("Bulk Upload Error:", error);
//     res.status(500).json({
//       message: "Failed to process CSV.",
//       error: error.message,
//     });
//   }
// };


exports.uploadBulkBrands = async (req, res) => {
  try {
    const { fileUrl } = req.body;
    if (!fileUrl) return res.status(400).json({ message: "File URL is required." });

    const validBrands = [];
    let rowNumber = 1;

    const response = await axios.get(fileUrl, { responseType: "stream" });

    response.data
      .pipe(csvParser())
      .on("data", (data) => {
        rowNumber++;
        const brandName = data.brandName?.toString().trim();
        const status = (data.status?.toString().trim() || "Active");

        if (!brandName || brandName === "" || brandName.toLowerCase() === "null") {
          return;
        }

        validBrands.push({
          brandName,
          status: ["Active", "Inactive"].includes(status) ? status : "Active",
        });
      })
      .on("end", async () => {
        if (validBrands.length === 0) {
          return res.status(400).json({ message: "No valid brands found in the CSV file." });
        }

        try {
          const existing = await Brand.find({
            brandName: { $in: validBrands.map(b => b.brandName) }
          }).select("brandName");

          const existingNames = new Set(existing.map(b => b.brandName.toLowerCase()));
          const brandsToInsert = [];
          const skipped = [];

          for (const brand of validBrands) {
            const normalizedName = brand.brandName.trim();
            
            if (existingNames.has(normalizedName.toLowerCase())) {
              skipped.push(normalizedName);
              continue;
            }

            const cleanName = normalizedName
              .replace(/[\u00A0-\uFFFF\u2013\u2014\u2018\u2019\u201C\u201D\u2026]/g, '')
              .trim();

            if (cleanName === "") continue;

            brandsToInsert.push({ brandName: cleanName, status: brand.status });
            existingNames.add(cleanName.toLowerCase());
          }

          let insertedCount = 0;
          if (brandsToInsert.length > 0) {
            try {
              const result = await Brand.insertMany(brandsToInsert, { ordered: false, rawResult: true });
              insertedCount = result.insertedIds ? Object.keys(result.insertedIds).length : 0;
            } catch (insertError) {
              if (insertError.code === 11000) {
                insertedCount = brandsToInsert.length - insertError.writeErrors.length;
              }
            }
          }

          res.status(201).json({
            message: "Bulk upload completed successfully!",
            inserted: insertedCount,
            skipped: skipped.length + (brandsToInsert.length - insertedCount),
            totalProcessed: validBrands.length,
          });

        } catch (error) {
          console.error("DB Error:", error);
          res.status(500).json({ message: "Failed to save brands.", error: error.message });
        }
      })
      .on("error", () => {
        res.status(400).json({ message: "Invalid CSV format." });
      });

  } catch (error) {
    console.error("Bulk Upload Error:", error);
    res.status(500).json({ message: "Server error during upload." });
  }
};