const Category = require("../../models/categoryList");
const axios = require("axios");
const csvParser = require("csv-parser");
const { Readable } = require("stream");
const mongoose = require("mongoose");
const validator = require("validator");




const createCategory = async (req, res) => {
  try {
    const { parentCategory, categories, addedBy } = req.body;

    // Check if parent category already exists
    const existingCategory = await Category.findOne({ parentCategory });
    
    if (existingCategory) {
      return res.status(400).json({ 
        success: false, 
        message: `Parent category '${parentCategory}' already exists` 
      });
    }

    // Validate parent category
    if (!['Men', 'Women', 'Kid'].includes(parentCategory)) {
      return res.status(400).json({
        success: false,
        message: "Parent category must be one of: Men, Women, Kid"
      });
    }

    // Create new parent category
    const newCategory = new Category({
      parentCategory,
      addedBy,
      categories: categories || [] // If no categories are provided, set as empty array
    });

    // Save the new category
    await newCategory.save();

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: newCategory
    });
    
  } catch (error) {
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }
    
    console.error('Error creating category:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


const addCategory = async (req, res) => {
  try {
    const { 
      parentCategory, 
      categoryName, 
      image,  // ✅ Image field add kiya
      subCategories = [], 
      status = 'active' 
    } = req.body;

    // Validate required fields
    if (!parentCategory) {
      return res.status(400).json({ 
        success: false, 
        message: 'Parent category is required' 
      });
    }

    if (!categoryName) {
      return res.status(400).json({ 
        success: false, 
        message: 'Category name is required' 
      });
    }

    // Check if parent category exists
    const existingParentCategory = await Category.findOne({ parentCategory });
    
    if (!existingParentCategory) {
      return res.status(404).json({ 
        success: false, 
        message: `Parent category '${parentCategory}' not found` 
      });
    }

    // Check if category already exists (case-insensitive)
    const categoryExists = existingParentCategory.categories.some(
      cat => cat.categoryName.toLowerCase() === categoryName.toLowerCase()
    );

    if (categoryExists) {
      return res.status(400).json({
        success: false,
        message: `Category '${categoryName}' already exists in parent category '${parentCategory}'`
      });
    }

    // Create new category object
    const newCategory = {
      categoryName,
      subCategories: subCategories || [],
      status: status || 'active'
    };

    // Add image only if provided
    if (image) {
      newCategory.image = image;
    }

    console.log('✅ Adding new category:', {
      parentCategory,
      categoryName,
      hasImage: !!image,
      subCategoriesCount: subCategories.length,
      status
    });

    // Add the new category to the parent
    existingParentCategory.categories.push(newCategory);

    // Update the 'updatedAt' field
    existingParentCategory.updatedAt = Date.now();

    // Save the updated document
    await existingParentCategory.save();

    console.log(`✅ Category '${categoryName}' added successfully to '${parentCategory}'`);

    res.status(200).json({
      success: true,
      message: `Category '${categoryName}' added successfully to '${parentCategory}'`,
      data: existingParentCategory
    });
    
  } catch (error) {
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }
    
    console.error('❌ Error adding category:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

const addSubcategory = async (req, res) => {
  try {
    const { parentCategory, categoryName, subCategoryName, status = 'active' } = req.body;

    // Check if parent category exists
    const existingParentCategory = await Category.findOne({ parentCategory });
    
    if (!existingParentCategory) {
      return res.status(404).json({ 
        success: false, 
        message: `Parent category '${parentCategory}' not found` 
      });
    }

    // Find the specific category inside the parent category
    const categoryIndex = existingParentCategory.categories.findIndex(
      cat => cat.categoryName === categoryName
    );

    if (categoryIndex === -1) {
      return res.status(404).json({
        success: false,
        message: `Category '${categoryName}' not found in parent category '${parentCategory}'`
      });
    }

    // Check if subcategory already exists to avoid duplicates
    const subcategoryExists = existingParentCategory.categories[categoryIndex].subCategories.some(
      sub => sub.subCategoryName === subCategoryName
    );

    if (subcategoryExists) {
      return res.status(400).json({
        success: false,
        message: `Subcategory '${subCategoryName}' already exists in category '${categoryName}'`
      });
    }

    // Add the new subcategory
    existingParentCategory.categories[categoryIndex].subCategories.push({
      subCategoryName,
      status
    });

    // Update the 'updatedAt' field
    existingParentCategory.updatedAt = Date.now();

    // Save the updated document
    await existingParentCategory.save();

    res.status(200).json({
      success: true,
      message: `Subcategory '${subCategoryName}' added successfully to '${categoryName}'`,
      data: existingParentCategory
    });
    
  } catch (error) {
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }
    
    console.error('Error adding subcategory:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

const getCategories = async (req, res) => {
  try {
    const categories = await Category.find();
    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Server error: ' + (error.message || 'Unknown error')
    });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    console.error('Error fetching category by ID:', error);
    res.status(500).json({
      success: false,
      message: 'Server error: ' + (error.message || 'Unknown error')
    });
  }
};

const getCategoriesByParent = async (req, res) => {
  try {
    const { parentCategory } = req.params;

    // Validate parent category
    if (!['Men', 'Women', 'Kid'].includes(parentCategory)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parent category. Must be Men, Women, or Kid'
      });
    }

    const category = await Category.findOne({ parentCategory });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: `No categories found for parent: ${parentCategory}`
      });
    }

    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    console.error('Error fetching categories by parent:', error);
    res.status(500).json({
      success: false,
      message: 'Server error: ' + (error.message || 'Unknown error')
    });
  }
};

const putCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Update timestamp
    updateData.updatedAt = Date.now();

    const category = await Category.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category
    });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({
      success: false,
      message: 'Server error: ' + (error.message || 'Unknown error')
    });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({
      success: false,
      message: 'Server error: ' + (error.message || 'Unknown error')
    });
  }
};

// const uploadBulkCategories = async (req, res) => {
//   try {
//     const { fileUrl } = req.body;
//     if (!fileUrl) {
//       return res.status(400).json({ success: false, message: "File URL is required." });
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
//         const parentCategory = data.parentCategory?.trim();
//         const categoryName = data.categoryName?.trim();
//         const subCategories = data.subCategories?.trim();
//         const status = data.status?.trim();
//         const imageUrl = data.imageUrl?.trim();

//         // Validate required fields
//         if (!parentCategory) {
//           errors.push(`Row ${results.length + 1}: Parent category is required.`);
//           return;
//         }
//         if (!['Men', 'Women', 'Kid'].includes(parentCategory)) {
//           errors.push(`Row ${results.length + 1}: Invalid parent category '${parentCategory}'. Must be Men, Women, or Kid.`);
//           return;
//         }
//         if (!categoryName) {
//           errors.push(`Row ${results.length + 1}: Category name is required.`);
//           return;
//         }
//         if (status && !["active", "inactive"].includes(status.toLowerCase())) {
//           errors.push(`Row ${results.length + 1}: Invalid status '${status}'. Must be active or inactive.`);
//           return;
//         }

//         results.push({
//           parentCategory,
//           categoryName,
//           subCategories: subCategories
//             ? subCategories.split(',').map(sub => ({ subCategoryName: sub.trim(), status: status || "active" }))
//             : [],
//           image: imageUrl || undefined,
//           status: status || "active",
//         });
//       })
//       .on("end", async () => {
//         if (errors.length > 0) {
//           return res.status(400).json({
//             success: false,
//             message: "Some rows contain errors.",
//             errors,
//             validCount: results.length,
//           });
//         }

//         try {
//           let addedCount = 0;
//           const duplicates = [];

//           // Group by parentCategory for efficient processing
//           const groupedByParent = results.reduce((acc, item) => {
//             acc[item.parentCategory] = acc[item.parentCategory] || [];
//             acc[item.parentCategory].push(item);
//             return acc;
//           }, {});

//           for (const parentCategory of Object.keys(groupedByParent)) {
//             const items = groupedByParent[parentCategory];

//             // Check if parentCategory exists
//             let parentDoc = await Category.findOne({ parentCategory });
//             if (!parentDoc) {
//               // Create new parentCategory
//               parentDoc = new Category({
//                 parentCategory,
//                 addedBy: req.user._id, // From adminauth middleware
//                 categories: [],
//                 createdAt: new Date(),
//                 updatedAt: new Date(),
//               });
//             }

//             // Check for duplicate categoryNames
//             const existingCategoryNames = parentDoc.categories.map(cat => cat.categoryName);
//             const validItems = items.filter(item => {
//               if (existingCategoryNames.includes(item.categoryName)) {
//                 duplicates.push(`${item.categoryName} in ${parentCategory}`);
//                 return false;
//               }
//               return true;
//             });

//             // Add valid categories
//             if (validItems.length > 0) {
//               parentDoc.categories.push(...validItems.map(item => ({
//                 categoryName: item.categoryName,
//                 image: item.image,
//                 subCategories: item.subCategories,
//                 status: item.status,
//               })));
//               parentDoc.updatedAt = new Date();
//               await parentDoc.save();
//               addedCount += validItems.length;
//             }
//           }

//           // Prepare response
//           const responseObj = {
//             success: true,
//             message: `Categories processed successfully! ${addedCount} categories added.`,
//             addedCount,
//           };
//           if (duplicates.length > 0) {
//             responseObj.message += ` Skipped ${duplicates.length} duplicate categories.`;
//             responseObj.duplicates = duplicates;
//           }

//           res.status(201).json(responseObj);
//         } catch (error) {
//           console.error("Bulk Upload Error:", error);
//           res.status(500).json({
//             success: false,
//             message: "Failed to save categories.",
//             error: error.message,
//           });
//         }
//       })
//       .on("error", (error) => {
//         console.error("CSV Parse Error:", error);
//         res.status(400).json({ success: false, message: "Invalid CSV format." });
//       });
//   } catch (error) {
//     console.error("Bulk Upload Error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Failed to process CSV.",
//       error: error.message,
//     });
//   }
// };

const uploadBulkCategories = async (req, res) => {
  try {
    const { fileUrl } = req.body;
    if (!fileUrl) {
      return res.status(400).json({ success: false, message: "File URL is required." });
    }

    const results = [];
    const errors = [];

    console.log("📥 Downloading CSV from:", fileUrl);

    // Download CSV from S3 URL
    const response = await axios.get(fileUrl, {
      responseType: "stream",
    });

    // Parse CSV stream with Promise wrapper
    await new Promise((resolve, reject) => {
      response.data
        .pipe(csvParser())
        .on("data", (data) => {
          const parentCategory = data.parentCategory?.trim();
          const categoryName = data.categoryName?.trim();
          const subCategories = data.subCategories?.trim();
          const status = data.status?.trim().toLowerCase();
          const imageUrl = data.imageUrl?.trim();

          const rowNumber = results.length + errors.length + 2;

          console.log(`\n📋 Processing Row ${rowNumber}:`, {
            parentCategory,
            categoryName,
            subCategories,
            imageUrl,
            status
          });

          // Validate parent category
          if (!parentCategory) {
            errors.push(`Row ${rowNumber}: Parent category is required.`);
            return;
          }
          if (!['Men', 'Women', 'Kid'].includes(parentCategory)) {
            errors.push(`Row ${rowNumber}: Invalid parent category '${parentCategory}'. Must be Men, Women, or Kid.`);
            return;
          }

          // Validate category name
          if (!categoryName) {
            errors.push(`Row ${rowNumber}: Category name is required.`);
            return;
          }

          // Validate status
          if (status && !["active", "inactive"].includes(status)) {
            errors.push(`Row ${rowNumber}: Invalid status '${status}'. Must be active or inactive.`);
            return;
          }

          // Validate image URL (only if provided)
          if (imageUrl && imageUrl.length > 0 && !validator.isURL(imageUrl)) {
            errors.push(`Row ${rowNumber}: Invalid image URL '${imageUrl}'.`);
            return;
          }

          // Parse subcategories
          let parsedSubCategories = [];
          if (subCategories && subCategories.length > 0) {
            parsedSubCategories = subCategories
              .split(',')
              .map(sub => sub.trim())
              .filter(sub => sub.length > 0)
              .map(sub => ({ 
                subCategoryName: sub, 
                status: status || "active" 
              }));
            
            console.log(`✅ Parsed ${parsedSubCategories.length} subcategories:`, parsedSubCategories);
          }

          // Build category object
          const categoryObj = {
            parentCategory,
            categoryName,
            subCategories: parsedSubCategories,
            status: status || "active",
          };

          // Add image only if valid URL provided
          if (imageUrl && imageUrl.length > 0) {
            categoryObj.image = imageUrl;
            console.log(`🖼️ Image URL added:`, imageUrl);
          }

          results.push(categoryObj);
        })
        .on("end", () => {
          console.log(`\n✅ CSV parsing completed. Total rows: ${results.length}, Errors: ${errors.length}`);
          resolve();
        })
        .on("error", (error) => {
          console.error("❌ CSV Parse Error:", error);
          reject(error);
        });
    });

    // Return errors if any
    if (errors.length > 0) {
      console.log("❌ Validation errors found:", errors);
      return res.status(400).json({
        success: false,
        message: "Some rows contain errors.",
        errors,
        validCount: results.length,
      });
    }

    console.log("\n💾 Starting database operations...");

    // Process results
    let addedCount = 0;
    let updatedCount = 0;
    const duplicates = [];
    const addedCategories = [];
    const updatedCategories = [];

    // Group by parentCategory
    const groupedByParent = results.reduce((acc, item) => {
      acc[item.parentCategory] = acc[item.parentCategory] || [];
      acc[item.parentCategory].push(item);
      return acc;
    }, {});

    for (const parentCategory of Object.keys(groupedByParent)) {
      const items = groupedByParent[parentCategory];
      console.log(`\n📦 Processing parent category: ${parentCategory} with ${items.length} items`);

      // Find or create parent category
      let parentDoc = await Category.findOne({ parentCategory });
      
      if (!parentDoc) {
        console.log(`➕ Creating new parent category: ${parentCategory}`);
        parentDoc = new Category({
          parentCategory,
          addedBy: req.admin?._id,
          categories: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      // Process each item
      for (const item of items) {
        // Find if category already exists (case-insensitive)
        const existingCategoryIndex = parentDoc.categories.findIndex(
          cat => cat.categoryName.toLowerCase() === item.categoryName.toLowerCase()
        );

        if (existingCategoryIndex !== -1) {
          // Category exists - UPDATE IT
          console.log(`🔄 Updating existing category: ${item.categoryName}`);
          
          const existingCategory = parentDoc.categories[existingCategoryIndex];
          let categoryUpdated = false;

          // Update image if provided in CSV
          if (item.image) {
            existingCategory.image = item.image;
            categoryUpdated = true;
            console.log(`🖼️ Updated image for ${item.categoryName}`);
          }

          // Update status if provided
          if (item.status) {
            existingCategory.status = item.status;
            categoryUpdated = true;
          }

          // Merge subcategories (avoid duplicates)
          if (item.subCategories && item.subCategories.length > 0) {
            const existingSubCategoryNames = existingCategory.subCategories.map(
              sub => sub.subCategoryName.toLowerCase()
            );

            const newSubCategories = item.subCategories.filter(
              newSub => !existingSubCategoryNames.includes(newSub.subCategoryName.toLowerCase())
            );

            if (newSubCategories.length > 0) {
              existingCategory.subCategories.push(...newSubCategories);
              categoryUpdated = true;
              console.log(`➕ Added ${newSubCategories.length} new subcategories to ${item.categoryName}:`, 
                newSubCategories.map(s => s.subCategoryName));
            } else {
              console.log(`⚠️ All subcategories already exist in ${item.categoryName}`);
            }
          }

          if (categoryUpdated) {
            parentDoc.categories[existingCategoryIndex] = existingCategory;
            updatedCount++;
            updatedCategories.push({
              parent: parentCategory,
              category: item.categoryName,
              image: existingCategory.image || 'No image',
              subCategoriesCount: existingCategory.subCategories.length,
              action: 'Updated'
            });
          } else {
            duplicates.push(`${item.categoryName} in ${parentCategory} (no changes)`);
          }

        } else {
          // Category doesn't exist - ADD NEW
          console.log(`➕ Adding new category: ${item.categoryName}`);
          
          const newCategory = {
            categoryName: item.categoryName,
            status: item.status,
            subCategories: item.subCategories || [],
          };

          // Add image if exists
          if (item.image) {
            newCategory.image = item.image;
          }

          console.log(`✅ Adding category:`, {
            name: newCategory.categoryName,
            hasImage: !!newCategory.image,
            subCategoriesCount: newCategory.subCategories.length,
            status: newCategory.status
          });

          parentDoc.categories.push(newCategory);
          addedCount++;
          addedCategories.push({
            parent: parentCategory,
            category: newCategory.categoryName,
            image: newCategory.image || 'No image',
            subCategoriesCount: newCategory.subCategories.length,
            action: 'Added'
          });
        }
      }

      // Save the parent document
      parentDoc.updatedAt = new Date();
      await parentDoc.save();
      console.log(`💾 Saved changes to ${parentCategory}`);
    }

    console.log("\n🎉 Bulk upload completed!");
    console.log("Added categories:", addedCategories);
    console.log("Updated categories:", updatedCategories);

    // Send detailed response
    const responseObj = {
      success: true,
      message: `Processing completed! ${addedCount} added, ${updatedCount} updated.`,
      addedCount,
      updatedCount,
      addedCategories,
      updatedCategories,
    };

    if (duplicates.length > 0) {
      responseObj.message += ` ${duplicates.length} skipped (no changes needed).`;
      responseObj.duplicates = duplicates;
    }

    res.status(201).json(responseObj);

  } catch (error) {
    console.error("❌ Bulk Upload Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to process CSV.",
      error: error.message,
    });
  }
};

module.exports = {
  createCategory,
  addSubcategory,
  addCategory,
  getCategories,
  getCategoryById,
  getCategoriesByParent,
  putCategory,
  deleteCategory,
  uploadBulkCategories
};
