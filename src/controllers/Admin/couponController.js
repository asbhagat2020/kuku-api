

// controllers/Admin/couponController.js

const mongoose = require('mongoose');
const Coupon = require('../../models/coupon');
const Admin = require('../../models/admin');

// Function to check if a string is a valid ObjectId
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Create a new coupon
// exports.createCoupon = async (req, res) => {
//   try {
//     const { code, description, discountType, discountValue, maxDiscount, minPurchase, usageLimit, userSpecific, applicableProducts, applicableCategories, startDate, endDate } = req.body;

//     // Check if applicableProducts and applicableCategories are valid ObjectIds
//     const validApplicableProducts = applicableProducts.filter((id) => isValidObjectId(id));
//     const validApplicableCategories = applicableCategories.filter((id) => isValidObjectId(id));

//     const coupon = new Coupon({
//       code,
//       description,
//       discountType,
//       discountValue,
//       maxDiscount,
//       minPurchase,
//       usageLimit,
//       userSpecific,
//       applicableProducts: validApplicableProducts.map((id) => new mongoose.Types.ObjectId(id)),
//       applicableCategories: validApplicableCategories.map((id) => new mongoose.Types.ObjectId(id)),
//       startDate,
//       endDate,
//       addedBy: new mongoose.Types.ObjectId(req.admin._id),
//       isActive: true,
//     });

//     await coupon.save();
//     res.status(201).json({
//       message: 'Coupon created successfully',
//       coupon,
//     });
//   } catch (error) {
//     console.error('Error creating coupon:', error.message);
//     console.error('Error stack:', error.stack);
//     res.status(500).json({
//       error: true,
//       message: error.message,
//     });
//   }
// };

exports.createCoupon = async (req, res) => {
  try {
    const {
      code,
      description,
      discountType,
      discountValue,
      maxDiscount,
      minPurchase,
      usageLimit,
      userSpecific,
      applicableProducts,
      applicableCategories,
      startDate,
      endDate
    } = req.body;

    // Validate required fields
    if (!code || !discountType || !discountValue || !userSpecific || !startDate || !endDate) {
      return res.status(400).json({
        error: true,
        message: 'Missing required fields: code, discountType, discountValue, userSpecific, startDate, endDate'
      });
    }

    // Validate discount type and value
    if (!['Percentage', 'Flat'].includes(discountType)) {
      return res.status(400).json({
        error: true,
        message: 'discountType must be either "Percentage" or "Flat"'
      });
    }

    if (discountValue <= 0) {
      return res.status(400).json({
        error: true,
        message: 'discountValue must be greater than 0'
      });
    }

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
      return res.status(400).json({
        error: true,
        message: 'End date must be after start date'
      });
    }

    // Check if applicableProducts are valid ObjectIds (if provided)
    let validApplicableProducts = [];
    if (applicableProducts && Array.isArray(applicableProducts)) {
      validApplicableProducts = applicableProducts.filter((id) => isValidObjectId(id));

      if (applicableProducts.length !== validApplicableProducts.length) {
        return res.status(400).json({
          error: true,
          message: 'Some product IDs are invalid'
        });
      }
    }

    // Get applicable categories from frontend (no validation)
    let validApplicableCategories = [];
    if (applicableCategories && Array.isArray(applicableCategories)) {
      validApplicableCategories = applicableCategories;
    }

    const coupon = new Coupon({
      code: code.trim().toUpperCase(), // Normalize coupon code
      description: description ? description.trim() : undefined,
      discountType,
      discountValue,
      maxDiscount: maxDiscount || undefined,
      minPurchase: minPurchase || 0,
      usageLimit: usageLimit || undefined,
      userSpecific,
      applicableProducts: validApplicableProducts.map((id) => new mongoose.Types.ObjectId(id)),
      applicableCategories: validApplicableCategories,
      startDate: start,
      endDate: end,
      addedBy: new mongoose.Types.ObjectId(req.admin._id),
      isActive: true,
    });

    await coupon.save();

    res.status(201).json({
      success: true,
      message: 'Coupon created successfully',
      coupon,
    });
  } catch (error) {
    console.error('Error creating coupon:', error.message);
    console.error('Error stack:', error.stack);

    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(409).json({
        error: true,
        message: 'Coupon code already exists',
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: true,
        message: 'Validation failed',
        details: validationErrors,
      });
    }

    res.status(500).json({
      error: true,
      message: 'Internal server error',
    });
  }
};
// Get all coupons
// exports.getCoupons = async (req, res) => {
//   try {
//     const coupons = await Coupon.find().populate('addedBy', '_id name email').populate('applicableProducts', '_id name').populate('applicableCategories', '_id name');
//     res.status(200).json({
//       message: 'Coupons retrieved successfully',
//       coupons,
//     });
//   } catch (error) {
//     console.error('Error retrieving coupons:', error.message);
//     console.error('Error stack:', error.stack);
//     res.status(500).json({
//       error: true,
//       message: error.message,
//     });
//   }
// };

// Get a coupon by ID
// exports.getCouponById = async (req, res) => {
//   try {
//     const id = req.params.id;
//     const coupon = await Coupon.findById(id).populate('addedBy', '_id name email').populate('applicableProducts', '_id name').populate('applicableCategories', '_id name');
//     if (!coupon) {
//       return res.status(404).json({
//         error: true,
//         message: 'Coupon not found',
//       });
//     }
//     res.status(200).json({
//       message: 'Coupon retrieved successfully',
//       coupon,
//     });
//   } catch (error) {
//     console.error('Error retrieving coupon:', error.message);
//     console.error('Error stack:', error.stack);
//     res.status(500).json({
//       error: true,
//       message: error.message,
//     });
//   }
// };


// Update an existing coupon
// exports.updateCoupon = async (req, res) => {
//   try {
//     const id = req.params.id;
//     const { code, description, discountType, discountValue, maxDiscount, minPurchase, usageLimit, userSpecific, applicableCategories, startDate, endDate, isActive } = req.body;

//     // Check if applicableCategories are valid ObjectIds
//     const validApplicableCategories = applicableCategories.filter((id) => mongoose.Types.ObjectId.isValid(id));

//     const coupon = await Coupon.findByIdAndUpdate(id, {
//       code,
//       description,
//       discountType,
//       discountValue,
//       maxDiscount,
//       minPurchase,
//       usageLimit,
//       userSpecific,
//       applicableCategories: validApplicableCategories.map((id) => new mongoose.Types.ObjectId(id)),
//       startDate,
//       endDate,
//       isActive,
//     }, { new: true });

//     if (!coupon) {
//       return res.status(404).json({
//         error: true,
//         message: 'Coupon not found',
//       });
//     }

//     res.status(200).json({
//       message: 'Coupon updated successfully',
//       coupon,
//     });
//   } catch (error) {
//     console.error('Error updating coupon:', error.message);
//     console.error('Error stack:', error.stack);
//     res.status(500).json({
//       error: true,
//       message: error.message,
//     });
//   }
// };


exports.getCouponById = async (req, res) => {
  try {
    const id = req.params.id;
    const coupon = await Coupon.findById(id)
      .populate('addedBy', '_id name email')
      .populate('applicableProducts', '_id name');

    if (!coupon) {
      return res.status(404).json({
        error: true,
        message: 'Coupon not found',
      });
    }

    res.status(200).json({
      message: 'Coupon retrieved successfully',
      coupon,
    });
  } catch (error) {
    console.error('Error retrieving coupon:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      error: true,
      message: error.message,
    });
  }
};

exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find()
      .populate('addedBy', '_id name email')
      .populate('applicableProducts', '_id name');

    return res.status(200).json({
      message: 'Coupons retrieved successfully',
      coupons,
    });
  } catch (error) {
    console.error('Error retrieving coupons:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      error: true,
      message: error.message,
    });
  }
};
exports.verifyCoupon = async (req, res) => {
  try {
    const userId = req.user._id;

    const { couponCode, products, totalAmount } = req.body;

    // Find the coupon
    const coupon = await Coupon.findOne({
      code: couponCode,
      isActive: true,
      startDate: { $lte: new Date() },
      endDate: { $gte: new Date() }
    });

    if (!coupon) {
      return res.status(400).send({
        success: false,
        message: "Invalid coupon or coupon expired"
      });
    }

    // Check if user already used this coupon
    if (coupon.userId.includes(userId)) {
      return res.status(400).send({
        message: "You have already used this coupon"
      });
    }

    // Check usage limit
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({
        success: false,
        message: "Coupon usage limit exceeded"
      });
    }

    // Check minimum purchase amount
    if (coupon.minPurchase && totalAmount < coupon.minPurchase) {
      return res.status(400).json({
        success: false,
        message: `Minimum purchase amount should be ₹${coupon.minPurchase}`
      });
    }

    // Initialize discount amount
    let discountAmount = 0;
    let applicableAmount = 0;

    // Check if coupon is category specific
    if (coupon.applicableCategories && coupon.applicableCategories.length > 0) {
      // Filter products that match the coupon categories
      const eligibleProducts = products.filter(product => {
        return coupon.applicableCategories.some(
          category =>
            category.parentCategory === product.parentCategory &&
            category.categoryName === product.categoryName
        );
      });

      // Calculate total amount of eligible products
      applicableAmount = eligibleProducts.reduce(
        (sum, product) => sum + (product.price * product.quantity),
        0
      );

      if (applicableAmount === 0) {
        return res.status(400).json({
          success: false,
          message: "Coupon not applicable for selected products"
        });
      }
    }
    else if (coupon.applicableProducts && coupon.applicableProducts.length > 0) {
      // Check if coupon is product specific
      const eligibleProducts = products.filter(product =>
        coupon.applicableProducts.includes(product._id)
      );

      applicableAmount = eligibleProducts.reduce(
        (sum, product) => sum + (product.price * product.quantity),
        0
      );

      if (applicableAmount === 0) {
        return res.status(400).json({
          success: false,
          message: "Coupon not applicable for selected products"
        });
      }
    } else {
      // Coupon applicable to all products
      applicableAmount = totalAmount;
    }

    // Calculate discount
    if (coupon.discountType === "Percentage") {
      discountAmount = (applicableAmount * coupon.discountValue) / 100;
      // Apply max discount cap if exists
      if (coupon.maxDiscount) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscount);
      }
    } else {
      discountAmount = coupon.discountValue;
    }

    return res.status(200).json({
      success: true,
      message: "Coupon applied successfully",
      data: {
        discountAmount,
        finalAmount: totalAmount - discountAmount,
        couponCode: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue
      }
    });

  } catch (error) {
    console.log("Error", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};


exports.updateCoupon = async (req, res) => {
  try {
    const id = req.params.id;
    const {
      code,
      description,
      discountType,
      discountValue,
      maxDiscount,
      minPurchase,
      usageLimit,
      userSpecific,
      applicableProducts,
      applicableCategories,
      startDate,
      endDate,
      isActive
    } = req.body;

    // Validate discount type if provided
    if (discountType && !['Percentage', 'Flat'].includes(discountType)) {
      return res.status(400).json({
        error: true,
        message: 'discountType must be either "Percentage" or "Flat"'
      });
    }

    // Validate discount value if provided
    if (discountValue !== undefined && discountValue <= 0) {
      return res.status(400).json({
        error: true,
        message: 'discountValue must be greater than 0'
      });
    }

    // Validate dates if both are provided
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (start >= end) {
        return res.status(400).json({
          error: true,
          message: 'End date must be after start date'
        });
      }
    }

    // Validate applicable products if provided
    let validApplicableProducts = [];
    if (applicableProducts && Array.isArray(applicableProducts)) {
      validApplicableProducts = applicableProducts.filter((id) => mongoose.Types.ObjectId.isValid(id));

      if (applicableProducts.length !== validApplicableProducts.length) {
        return res.status(400).json({
          error: true,
          message: 'Some product IDs are invalid'
        });
      }
    }

    // Validate applicable categories if provided
    let validApplicableCategories = [];
    if (applicableCategories && Array.isArray(applicableCategories)) {
      // Validate each category object
      for (const category of applicableCategories) {
        if (!category.parentCategory || !category.categoryName) {
          return res.status(400).json({
            error: true,
            message: 'Each applicable category must have parentCategory and categoryName'
          });
        }

        if (!['Men', 'Women', 'Kid'].includes(category.parentCategory)) {
          return res.status(400).json({
            error: true,
            message: 'parentCategory must be one of: Men, Women, Kid'
          });
        }
      }
      validApplicableCategories = applicableCategories;
    }

    // Build update object with only provided fields
    const updateData = {};
    if (code !== undefined) updateData.code = code.trim().toUpperCase();
    if (description !== undefined) updateData.description = description ? description.trim() : undefined;
    if (discountType !== undefined) updateData.discountType = discountType;
    if (discountValue !== undefined) updateData.discountValue = discountValue;
    if (maxDiscount !== undefined) updateData.maxDiscount = maxDiscount;
    if (minPurchase !== undefined) updateData.minPurchase = minPurchase;
    if (usageLimit !== undefined) updateData.usageLimit = usageLimit;
    if (userSpecific !== undefined) updateData.userSpecific = userSpecific;
    if (applicableProducts !== undefined) {
      updateData.applicableProducts = validApplicableProducts.map((id) => new mongoose.Types.ObjectId(id));
    }
    if (applicableCategories !== undefined) {
      updateData.applicableCategories = validApplicableCategories;
    }
    if (startDate !== undefined) updateData.startDate = new Date(startDate);
    if (endDate !== undefined) updateData.endDate = new Date(endDate);
    if (isActive !== undefined) updateData.isActive = isActive;

    const coupon = await Coupon.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true
    })
      .populate('addedBy', '_id name email')
      .populate('applicableProducts', '_id name');

    if (!coupon) {
      return res.status(404).json({
        error: true,
        message: 'Coupon not found',
      });
    }

    res.status(200).json({
      message: 'Coupon updated successfully',
      coupon,
    });
  } catch (error) {
    console.error('Error updating coupon:', error.message);
    console.error('Error stack:', error.stack);

    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(409).json({
        error: true,
        message: 'Coupon code already exists',
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: true,
        message: 'Validation failed',
        details: validationErrors,
      });
    }

    res.status(500).json({
      error: true,
      message: error.message,
    });
  }
};
// Delete a coupon
exports.deleteCoupon = async (req, res) => {
  try {
    const id = req.params.id;
    await Coupon.findByIdAndDelete(id);
    res.status(200).json({
      message: 'Coupon deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting coupon:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      error: true,
      message: error.message,
    });
  }
};
