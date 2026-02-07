const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const Product = require("../models/product");
const User = require("../models/user");
const Admin = require("../models/admin");
const Warehouse = require("../models/warehouseAddress.js")
const isValidObjectId = mongoose.Types.ObjectId.isValid;
const {
  createProductApprovalNotification,
  createNotification,
} = require("./notificationController.js");
const Condition = require("../models/conditions"); // Adjust the path as needed
const Size = require("../models/sizes"); // Adjust the path as needed
const Color = require("../models/colors"); // Adjust the path as needed
const Category = require("../models/categoryList"); // Adjust the path as needed
const Brand = require("../models/brands"); // Adjust the path as needed
const PickupAddress = require("../models/pickupAddress"); // Adjust the path as needed
const Coupon = require("../models/coupon"); // Adjust the path as needed
const Offer = require("../models/offer"); // Adjust the path as needed
const Order = require("../models/order");


exports.addProductUser = async (req, res) => {
  try {
    const sellerId = req.user._id;

    const {
      productType,
      condition,
      name,
      size,
      openToRent,
      usage,
      damages,
      pickupAddress,
      color,
      category,
      brand,
      description,
      price,
      images,
      pricePerDay,
      // pricePerHour,
      deposit,
      onSale,
      discountPercentage,
      isTopBrand,
      coupon,
    } = req.body;

    // Process condition
    let conditionId = condition;
    if (
      typeof condition === "string" &&
      !mongoose.Types.ObjectId.isValid(condition)
    ) {
      const existingCondition = await Condition.findOne({
        conditionName: condition,
      });
      if (existingCondition) {
        conditionId = existingCondition._id;
      } else {
        return res.status(400).json({
          message: `Condition "${condition}" not found. Please use a valid condition ID or create the condition first.`,
        });
      }
    }

    // Process size
    let sizeId = size;
    if (typeof size === "string" && !mongoose.Types.ObjectId.isValid(size)) {
      const existingSize = await Size.findOne({ sizeName: size });
      if (existingSize) {
        sizeId = existingSize._id;
      } else {
        return res.status(400).json({
          message: `Size "${size}" not found. Please use a valid size ID or create the size first.`,
        });
      }
    }

    // Process color
    let colorId = color;
    if (typeof color === "string" && !mongoose.Types.ObjectId.isValid(color)) {
      let existingColor = await Color.findOne({ colorName: color });
      if (!existingColor) {
        // Create new color if it doesn't exist
        existingColor = new Color({
          colorName: color,
          status: "Active",
        });
        await existingColor.save();
      }
      colorId = existingColor._id;
    }

    // Process brand
    let brandId = brand;
    if (typeof brand === "string" && !mongoose.Types.ObjectId.isValid(brand)) {
      let existingBrand = await Brand.findOne({ brandName: brand });
      if (!existingBrand) {
        // Create new brand if it doesn't exist
        existingBrand = new Brand({
          brandName: brand,
          status: "Active",
        });
        await existingBrand.save();
      }
      brandId = existingBrand._id;
    }

    // Process category
    let categoryData = category;
    if (typeof category === "object") {
      categoryData = category; // Already in the correct format
    } else if (
      typeof category === "string" &&
      !mongoose.Types.ObjectId.isValid(category)
    ) {
      const existingCategory = await Category.findOne({
        categoryName: category,
      });
      if (existingCategory) {
        categoryData = {
          parentCategory: existingCategory.parentCategory,
          categoryName: existingCategory.categoryName,
          subCategoryName: existingCategory.subCategoryName,
        };
      } else {
        return res.status(400).json({
          message: `Category "${category}" not found. Please use a valid category ID or create the category first.`,
        });
      }
    }

    // Process pickupAddress
    let pickupAddressId = pickupAddress;
    if (
      typeof pickupAddress === "object" &&
      !mongoose.Types.ObjectId.isValid(pickupAddress)
    ) {
      const newAddress = new PickupAddress({
        ...pickupAddress,
        seller: sellerId,
      });
      const savedAddress = await newAddress.save();
      pickupAddressId = savedAddress._id;
    } else if (
      typeof pickupAddress === "string" &&
      mongoose.Types.ObjectId.isValid(pickupAddress)
    ) {
      const addressExists = await PickupAddress.findById(pickupAddress);
      if (!addressExists) {
        return res.status(400).json({
          message: `PickupAddress with ID ${pickupAddress} not found`,
        });
      }
    } else {
      return res.status(400).json({
        message:
          "Invalid pickupAddress. Must be an existing ID or a complete address object.",
      });
    }

    // Process coupon
    let couponIds = [];
    if (coupon && Array.isArray(coupon)) {
      for (const couponCode of coupon) {
        if (
          typeof couponCode === "string" &&
          !mongoose.Types.ObjectId.isValid(couponCode)
        ) {
          const couponDoc = await Coupon.findOne({ code: couponCode });
          if (couponDoc) {
            couponIds.push(couponDoc._id);
          } else {
            return res.status(400).json({
              message: `Coupon code "${couponCode}" not found.`,
            });
          }
        } else if (mongoose.Types.ObjectId.isValid(couponCode)) {
          couponIds.push(couponCode);
        }
      }
    }

    // Validate rental-specific rules
    if (openToRent === "Yes") {
      if (price <= 500) {
        return res.status(400).json({
          message:
            "Renting option is available only when the price of the product is above 500 AED",
        });
      }

      if (!pricePerDay || pricePerDay <= 0) {
        return res.status(400).json({
          message:
            "A valid daily rental price is required when item is available for rent",
        });
      }
    }

    // Create the product
    const newProduct = new Product({
      productType,
      condition: conditionId,
      name,
      size: sizeId,
      openToRent,
      usage,
      damages,
      seller: sellerId,
      pickupAddress: pickupAddressId,
      color: colorId,
      category: categoryData,
      brand: brandId,
      description,
      price,
      images,
      pricePerDay,
      // pricePerHour,
      deposit,
      onSale,
      discountPercentage,
      isTopBrand,
      coupon: couponIds.length > 0 ? couponIds : coupon,
    });

    const savedProduct = await newProduct.save();
    await User.findByIdAndUpdate(
      sellerId,
      { $push: { products: savedProduct._id } },
      { new: true }
    );

    // Populate references
    const populatedProduct = await Product.findById(savedProduct._id)
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("brand")
      .populate("coupon");

    res.status(201).json({
      message: "Product created successfully",
      product: populatedProduct,
    });
  } catch (error) {
    console.error("Create Product Error:", error.message);
    res.status(500).json({
      message: "Failed to create product",
      error: error.message,
    });
  }
};

// exports.addProductAdmin = async (req, res) => {
//   try {
//     const adminId = req.admin._id;
//     const admin = await Admin.findById(adminId);

//     if (!admin) {
//       return res.status(404).json({ message: "Admin not found" });
//     }

//     const {
//       productType,
//       condition,
//       name,
//       size,
//       openToRent,
//       usage,
//       damages,
//       pickupAddress,
//       color,
//       category,
//       brand,
//       description,
//       price,
//       images,
//       pricePerDay,
//       // pricePerHour, // Added
//       deposit, // Added
//       onSale,
//       discountPercentage,
//       isTopBrand,
//       coupon,
//     } = req.body;

//     let userId;
//     let user = null;

//     if (admin.phone) {
//       user = await User.findOne({ phone: admin.phone });
//     }

//     if (!user && admin.email) {
//       user = await User.findOne({ email: admin.email });
//     }

//     if (!user) {
//       const newUser = new User({
//         name: admin.name,
//         email: admin.email,
//         phone: admin.phone,
//         verified: true,
//         joinedOn: Date.now(),
//         role: "Admin-User",
//         ProfileImg: admin.avatar,
//         description: `Admin account for ${admin.name}`,
//         otpVerified: true,
//       });
//       user = await newUser.save();
//       userId = user._id;
//     } else {
//       userId = user._id;
//     }

//     // Process condition
//     let conditionId = condition;
//     if (
//       typeof condition === "string" &&
//       !mongoose.Types.ObjectId.isValid(condition)
//     ) {
//       const existingCondition = await Condition.findOne({
//         conditionName: condition,
//       });
//       if (existingCondition) {
//         conditionId = existingCondition._id;
//       } else {
//         return res.status(400).json({
//           message: `Condition "${condition}" not found. Please use a valid condition ID or create the condition first.`,
//         });
//       }
//     }

//     // Process size
//     let sizeId = size;
//     if (typeof size === "string" && !mongoose.Types.ObjectId.isValid(size)) {
//       const existingSize = await Size.findOne({ sizeName: size });
//       if (existingSize) {
//         sizeId = existingSize._id;
//       } else {
//         return res.status(400).json({
//           message: `Size "${size}" not found. Please use a valid size ID or create the size first.`,
//         });
//       }
//     }

//     // Process color
//     let colorId = color;
//     if (typeof color === "string" && !mongoose.Types.ObjectId.isValid(color)) {
//       const existingColor = await Color.findOne({ colorName: color });
//       if (existingColor) {
//         colorId = existingColor._id;
//       } else {
//         return res.status(400).json({
//           message: `Color "${color}" not found. Please use a valid color ID or create the color first.`,
//         });
//       }
//     }

//     // Process category
//     let categoryId = category;
//     if (
//       typeof category === "string" &&
//       !mongoose.Types.ObjectId.isValid(category)
//     ) {
//       const existingCategory = await Category.findOne({
//         categoryName: category,
//       });
//       if (existingCategory) {
//         categoryId = existingCategory._id;
//       } else {
//         return res.status(400).json({
//           message: `Category "${category}" not found. Please use a valid category ID or create the category first.`,
//         });
//       }
//     }

//     // Process brand
//     let brandId = brand;
//     if (typeof brand === "string" && !mongoose.Types.ObjectId.isValid(brand)) {
//       const existingBrand = await Brand.findOne({ brandName: brand });
//       if (existingBrand) {
//         brandId = existingBrand._id;
//       } else {
//         return res.status(400).json({
//           message: `Brand "${brand}" not found. Please use a valid brand ID or create the brand first.`,
//         });
//       }
//     }

//     // Process pickupAddress
//     let pickupAddressId = pickupAddress;
//     if (
//       typeof pickupAddress === "object" &&
//       !mongoose.Types.ObjectId.isValid(pickupAddress)
//     ) {
//       const newAddress = new PickupAddress({
//         ...pickupAddress,
//         seller: userId,
//         admin: adminId,
//       });
//       const savedAddress = await newAddress.save();
//       pickupAddressId = savedAddress._id;
//     } else if (
//       typeof pickupAddress === "string" &&
//       mongoose.Types.ObjectId.isValid(pickupAddress)
//     ) {
//       const addressExists = await PickupAddress.findById(pickupAddress);
//       if (!addressExists) {
//         return res.status(400).json({
//           message: `PickupAddress with ID ${pickupAddress} not found`,
//         });
//       }
//     } else {
//       return res.status(400).json({
//         message:
//           "Invalid pickupAddress. Must be an existing ID or a complete address object.",
//       });
//     }

//     // Process coupon
//     let couponIds = [];
//     if (coupon && Array.isArray(coupon)) {
//       for (const couponCode of coupon) {
//         if (
//           typeof couponCode === "string" &&
//           !mongoose.Types.ObjectId.isValid(couponCode)
//         ) {
//           const couponDoc = await Coupon.findOne({ code: couponCode });
//           if (couponDoc) {
//             couponIds.push(couponDoc._id);
//           } else {
//             return res.status(400).json({
//               message: `Coupon code "${couponCode}" not found.`,
//             });
//           }
//         } else if (mongoose.Types.ObjectId.isValid(couponCode)) {
//           couponIds.push(couponCode);
//         }
//       }
//     }

//     // Validate rental-specific rules
//     if (openToRent === "Yes") {
//       if (price <= 500) {
//         return res.status(400).json({
//           message:
//             "Renting option is available only when the price of the product is above 500 AED",
//         });
//       }

//       if (!pricePerDay || pricePerDay <= 0) {
//         return res.status(400).json({
//           message:
//             "A valid daily rental price is required when item is available for rent",
//         });
//       }

//       // if (!pricePerHour || pricePerHour <= 0) {
//       //   return res.status(400).json({
//       //     message:
//       //       "A valid hourly rental price is required when item is available for rent",
//       //   });
//       // }

//       if (!deposit || deposit <= 0) {
//         return res.status(400).json({
//           message:
//             "A valid deposit amount is required when item is available for rent",
//         });
//       }
//     }

//     // Create the product
//     const newProduct = new Product({
//       productType,
//       condition: conditionId,
//       name,
//       size: sizeId,
//       openToRent,
//       usage,
//       damages,
//       seller: userId,
//       admin: adminId,
//       pickupAddress: pickupAddressId,
//       color: colorId,
//       category: categoryId,
//       brand: brandId,
//       description,
//       price,
//       images,
//       pricePerDay,
//       // pricePerHour, // Added
//       deposit, // Added
//       onSale,
//       discountPercentage,
//       isTopBrand,
//       coupon: couponIds.length > 0 ? couponIds : coupon,
//       approval: {
//         status: "Accepted",
//         updatedAt: Date.now(),
//         approvedBy: adminId,
//       },
//       isAdminCreated: true,
//     });

//     const savedProduct = await newProduct.save();

//     await User.findByIdAndUpdate(userId, {
//       $push: { products: savedProduct._id },
//     });

//     const populatedProduct = await Product.findById(savedProduct._id)
//       .populate("condition")
//       .populate("size")
//       .populate("seller")
//       .populate("admin")
//       .populate("pickupAddress")
//       .populate("color")
//       .populate("category")
//       .populate("brand")
//       .populate("coupon");

//     const userCreationStatus = user && user.isNew ? "created" : "existing";

//     res.status(201).json({
//       message: "Product created successfully by admin",
//       product: populatedProduct,
//       userStatus: userCreationStatus,
//     });
//   } catch (error) {
//     console.error("Admin Create Product Error:", error.message);
//     res.status(500).json({
//       message: "Failed to create product",
//       error: error.message,
//     });
//   }
// };

exports.addProductAdmin = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const admin = await Admin.findById(adminId);

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const {
      productType,
      condition,
      name,
      size,
      openToRent,
      usage,
      damages,
      pickupAddress,
      warehouseAddress,
      color,
      category, // This is an OBJECT from frontend
      brand,
      description,
      price,
      images,
      pricePerDay,
      deposit,
      onSale,
      discountPercentage,
      isTopBrand,
      coupon,
    } = req.body;

    console.log("Received productType:", productType);
    console.log("Received category:", category);
    console.log("Received warehouseAddress:", warehouseAddress);
    console.log("Received pickupAddress:", pickupAddress);

    let userId;
    let user = null;

    if (admin.phone) {
      user = await User.findOne({ phone: admin.phone });
    }

    if (!user && admin.email) {
      user = await User.findOne({ email: admin.email });
    }

    if (!user) {
      const newUser = new User({
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        verified: true,
        joinedOn: Date.now(),
        role: "Admin-User",
        ProfileImg: admin.avatar,
        description: `Admin account for ${admin.name}`,
        otpVerified: true,
      });
      user = await newUser.save();
      userId = user._id;
    } else {
      userId = user._id;
    }

    // Process condition
    let conditionId = condition;
    if (
      typeof condition === "string" &&
      !mongoose.Types.ObjectId.isValid(condition)
    ) {
      const existingCondition = await Condition.findOne({
        conditionName: condition,
      });
      if (existingCondition) {
        conditionId = existingCondition._id;
      } else {
        return res.status(400).json({
          message: `Condition "${condition}" not found. Please use a valid condition ID or create the condition first.`,
        });
      }
    }

    // Process size
    let sizeId = size;
    if (typeof size === "string" && !mongoose.Types.ObjectId.isValid(size)) {
      const existingSize = await Size.findOne({ sizeName: size });
      if (existingSize) {
        sizeId = existingSize._id;
      } else {
        return res.status(400).json({
          message: `Size "${size}" not found. Please use a valid size ID or create the size first.`,
        });
      }
    }

    // Process color
    let colorId = color;
    if (typeof color === "string" && !mongoose.Types.ObjectId.isValid(color)) {
      const existingColor = await Color.findOne({ colorName: color });
      if (existingColor) {
        colorId = existingColor._id;
      } else {
        return res.status(400).json({
          message: `Color "${color}" not found. Please use a valid color ID or create the color first.`,
        });
      }
    }

    // Process category - Frontend sends it as an object
    let categoryData = category;
    if (typeof category === "object" && category !== null) {
      // Category is already an object with parentCategory, categoryName, subCategoryName
      categoryData = {
        parentCategory: category.parentCategory,
        categoryName: category.categoryName,
        subCategoryName: category.subCategoryName || "",
      };
    } else if (
      typeof category === "string" &&
      !mongoose.Types.ObjectId.isValid(category)
    ) {
      // If it's a string, try to find the category
      const existingCategory = await Category.findOne({
        categoryName: category,
      });
      if (existingCategory) {
        categoryData = {
          parentCategory: existingCategory.parentCategory,
          categoryName: existingCategory.categoryName,
          subCategoryName: existingCategory.subCategoryName || "",
        };
      } else {
        return res.status(400).json({
          message: `Category "${category}" not found. Please use a valid category or create the category first.`,
        });
      }
    }

    // Process brand
    let brandId = brand;
    if (typeof brand === "string" && !mongoose.Types.ObjectId.isValid(brand)) {
      const existingBrand = await Brand.findOne({ brandName: brand });
      if (existingBrand) {
        brandId = existingBrand._id;
      } else {
        return res.status(400).json({
          message: `Brand "${brand}" not found. Please use a valid brand ID or create the brand first.`,
        });
      }
    }

    // Determine which address to use based on productType
    const isKukitPurchase = productType === "Kukit Purchase";
    let pickupAddressId = null;
    let warehouseId = null;

    if (isKukitPurchase) {
      // For Kukit Purchase, handle warehouse address
      if (warehouseAddress) {
        if (
          typeof warehouseAddress === "object" &&
          !mongoose.Types.ObjectId.isValid(warehouseAddress)
        ) {
          // Create new warehouse address
          const newWarehouse = new PickupAddress({
            ...warehouseAddress,
            seller: userId,
            admin: adminId,
          });
          const savedWarehouse = await newWarehouse.save();
          warehouseId = savedWarehouse._id;
        } else if (
          typeof warehouseAddress === "string" &&
          mongoose.Types.ObjectId.isValid(warehouseAddress)
        ) {
          // Use existing warehouse ID
          const warehouseExists = await PickupAddress.findById(warehouseAddress);
          if (!warehouseExists) {
            return res.status(400).json({
              message: `Warehouse address with ID ${warehouseAddress} not found`,
            });
          }
          warehouseId = warehouseAddress;
        }
      } else {
        return res.status(400).json({
          message: "Warehouse address is required for Kukit Purchase products",
        });
      }
    } else {
      // For Listing and other types, handle pickup address
      if (pickupAddress) {
        if (
          typeof pickupAddress === "object" &&
          !mongoose.Types.ObjectId.isValid(pickupAddress)
        ) {
          const newAddress = new PickupAddress({
            ...pickupAddress,
            seller: userId,
            admin: adminId,
          });
          const savedAddress = await newAddress.save();
          pickupAddressId = savedAddress._id;
        } else if (
          typeof pickupAddress === "string" &&
          mongoose.Types.ObjectId.isValid(pickupAddress)
        ) {
          const addressExists = await PickupAddress.findById(pickupAddress);
          if (!addressExists) {
            return res.status(400).json({
              message: `PickupAddress with ID ${pickupAddress} not found`,
            });
          }
          pickupAddressId = pickupAddress;
        }
      } else if (openToRent === "Yes") {
        return res.status(400).json({
          message: "Pickup address is required when item is available for rent",
        });
      }
    }

    // Process coupon
    let couponIds = [];
    if (coupon && Array.isArray(coupon)) {
      for (const couponCode of coupon) {
        if (
          typeof couponCode === "string" &&
          !mongoose.Types.ObjectId.isValid(couponCode)
        ) {
          const couponDoc = await Coupon.findOne({ code: couponCode });
          if (couponDoc) {
            couponIds.push(couponDoc._id);
          } else {
            return res.status(400).json({
              message: `Coupon code "${couponCode}" not found.`,
            });
          }
        } else if (mongoose.Types.ObjectId.isValid(couponCode)) {
          couponIds.push(couponCode);
        }
      }
    }

    // Validate rental-specific rules
    if (openToRent === "Yes") {
      if (price <= 500) {
        return res.status(400).json({
          message:
            "Renting option is available only when the price of the product is above 500 AED",
        });
      }

      if (!pricePerDay || pricePerDay <= 0) {
        return res.status(400).json({
          message:
            "A valid daily rental price is required when item is available for rent",
        });
      }

      if (!deposit || deposit <= 0) {
        return res.status(400).json({
          message:
            "A valid deposit amount is required when item is available for rent",
        });
      }
    }

    // Create the product data
    const productData = {
      productType,
      condition: conditionId,
      name,
      size: sizeId,
      openToRent,
      usage,
      damages,
      seller: userId,
      admin: adminId,
      color: colorId,
      category: categoryData, // Use the processed category object
      brand: brandId,
      description,
      price,
      images,
      pricePerDay: openToRent === "Yes" ? pricePerDay : undefined,
      deposit: openToRent === "Yes" ? deposit : undefined,
      onSale,
      discountPercentage,
      isTopBrand,
      coupon: couponIds.length > 0 ? couponIds : undefined,
      approval: {
        status: "Accepted",
        updatedAt: Date.now(),
        approvedBy: adminId,
      },
      isAdminCreated: true,
    };

    // Add appropriate address based on productType
    if (isKukitPurchase && warehouseId) {
      productData.warehouse = warehouseId;
    } else if (pickupAddressId) {
      productData.pickupAddress = pickupAddressId;
    }

    console.log("Final productData before save:", JSON.stringify(productData, null, 2));

    const newProduct = new Product(productData);
    const savedProduct = await newProduct.save();

    await User.findByIdAndUpdate(userId, {
      $push: { products: savedProduct._id },
    });

    const populatedProduct = await Product.findById(savedProduct._id)
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("admin")
      .populate("pickupAddress")
      .populate("warehouse")
      .populate("color")
      .populate("brand")
      .populate("coupon");

    const userCreationStatus = user && user.isNew ? "created" : "existing";

    res.status(201).json({
      message: "Product created successfully by admin",
      product: populatedProduct,
      userStatus: userCreationStatus,
    });
  } catch (error) {
    console.error("Admin Create Product Error:", error.message);
    console.error("Full error:", error);
    res.status(500).json({
      message: "Failed to create product",
      error: error.message,
    });
  }
};


exports.getRentalProducts = async (req, res) => {
  try {
    const filter = { openToRent: "Yes" };

    const products = await Product.find(filter)
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("category")
      .populate("brand")
      .populate("orders")
      .populate("coupon")
      .populate("rent.rentedBy"); // nested populate for rent
    // Add the nested populate for rent.rentedBy like in the getAllProducts controller.

    if (!products.length) {
      return res.status(404).json({ message: "No rental products found" });
    }

    res.status(200).json({
      message: "Rental products fetched successfully",
      products,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch rental products",
      error: error.message,
    });
  }
};

// Get Rental Product Details
exports.getRentalProductDetails = async (req, res) => {
  const { productId } = req.params;

  try {
    const product = await Product.findById(productId).populate("seller").lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Rental product details fetched successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch rental product details",
      error: error.message,
    });
  }
};

exports.getAllRentalProducts = async (req, res) => {
  try {
    const filter = { openToRent: "Yes" };

    const products = await Product.find(filter)
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("category")
      .populate("brand")
      .populate("orders")
      .populate("coupon")
      .populate("rent.rentedBy")
      .lean();

    if (!products.length) {
      return res.status(404).json({ message: "No rental products found" });
    }

    res.status(200).json({
      message: "Rental products fetched successfully",
      products,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch rental products",
      error: error.message,
    });
  }
};

exports.editRentalProduct = async (req, res) => {
  const { productId } = req.params;
  const updatedDetails = req.body;

  try {
    let updatedData = { ...updatedDetails };

    // Process condition
    if (updatedDetails.condition) {
      if (
        typeof updatedDetails.condition === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.condition)
      ) {
        const existingCondition = await Condition.findOne({
          conditionName: updatedDetails.condition,
        });
        if (existingCondition) {
          updatedData.condition = existingCondition._id;
        } else {
          return res.status(400).json({
            message: `Condition "${updatedDetails.condition}" not found. Please use a valid condition ID or create the condition first.`,
          });
        }
      }
    }

    // Process size
    if (updatedDetails.size) {
      if (
        typeof updatedDetails.size === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.size)
      ) {
        const existingSize = await Size.findOne({
          sizeName: updatedDetails.size,
        });
        if (existingSize) {
          updatedData.size = existingSize._id;
        } else {
          return res.status(400).json({
            message: `Size "${updatedDetails.size}" not found. Please use a valid size ID or create the size first.`,
          });
        }
      }
    }

    // Process color
    if (updatedDetails.color) {
      if (
        typeof updatedDetails.color === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.color)
      ) {
        const existingColor = await Color.findOne({
          colorName: updatedDetails.color,
        });
        if (existingColor) {
          updatedData.color = existingColor._id;
        } else {
          return res.status(400).json({
            message: `Color "${updatedDetails.color}" not found. Please use a valid color ID or create the color first.`,
          });
        }
      }
    }

    // Process category
    if (updatedDetails.category) {
      if (
        typeof updatedDetails.category === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.category)
      ) {
        const existingCategory = await Category.findOne({
          categoryName: updatedDetails.category,
        });
        if (existingCategory) {
          updatedData.category = existingCategory._id;
        } else {
          return res.status(400).json({
            message: `Category "${updatedDetails.category}" not found. Please use a valid category ID or create the category first.`,
          });
        }
      }
    }

    // Process brand
    if (updatedDetails.brand) {
      if (
        typeof updatedDetails.brand === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.brand)
      ) {
        const existingBrand = await Brand.findOne({
          brandName: updatedDetails.brand,
        });
        if (existingBrand) {
          updatedData.brand = existingBrand._id;
        } else {
          return res.status(400).json({
            message: `Brand "${updatedDetails.brand}" not found. Please use a valid brand ID or create the brand first.`,
          });
        }
      }
    }

    // Process pickupAddress
    if (
      updatedDetails.pickupAddress &&
      typeof updatedDetails.pickupAddress === "object" &&
      !mongoose.Types.ObjectId.isValid(updatedDetails.pickupAddress)
    ) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const newAddress = new PickupAddress({
        ...updatedDetails.pickupAddress,
        admin: product.admin,
        seller: product.seller,
      });
      const savedAddress = await newAddress.save();
      updatedData.pickupAddress = savedAddress._id;
    }

    // Process coupon
    if (updatedDetails.coupon) {
      let couponIds = [];
      if (Array.isArray(updatedDetails.coupon)) {
        for (const couponCode of updatedDetails.coupon) {
          if (
            typeof couponCode === "string" &&
            !mongoose.Types.ObjectId.isValid(couponCode)
          ) {
            const couponDoc = await Coupon.findOne({ code: couponCode });
            if (couponDoc) {
              couponIds.push(couponDoc._id);
            } else {
              return res.status(400).json({
                message: `Coupon code "${couponCode}" not found.`,
              });
            }
          } else if (mongoose.Types.ObjectId.isValid(couponCode)) {
            couponIds.push(couponCode);
          }
        }
        updatedData.coupon =
          couponIds.length > 0 ? couponIds : updatedDetails.coupon;
      }
    }

    // Fetch the existing product
    const existingProduct = await Product.findById(productId);
    if (!existingProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Ensure the product is open to rent
    if (existingProduct.openToRent !== "Yes") {
      return res.status(400).json({
        message: "This product is not available for rent",
      });
    }

    // Determine final values
    const finalPrice =
      updatedDetails.price !== undefined
        ? updatedDetails.price
        : existingProduct.price;
    const finalPricePerDay =
      updatedDetails.pricePerDay !== undefined
        ? updatedDetails.pricePerDay
        : existingProduct.pricePerDay;
    // const finalPricePerHour =
    //   updatedDetails.pricePerHour !== undefined
    //     ? updatedDetails.pricePerHour
    //     : existingProduct.pricePerHour;
    const finalDeposit =
      updatedDetails.deposit !== undefined
        ? updatedDetails.deposit
        : existingProduct.deposit;

    // Validate rental-specific rules
    if (finalPrice <= 500) {
      return res.status(400).json({
        message:
          "Renting option is available only when the price of the product is above 500 AED",
      });
    }

    if (!finalPricePerDay || finalPricePerDay <= 0) {
      return res.status(400).json({
        message:
          "A valid daily rental price is required when item is available for rent",
      });
    }

    // if (!finalPricePerHour || finalPricePerHour <= 0) {
    //   return res.status(400).json({
    //     message:
    //       "A valid hourly rental price is required when item is available for rent",
    //   });
    // }

    if (!finalDeposit || finalDeposit <= 0) {
      return res.status(400).json({
        message:
          "A valid deposit amount is required when item is available for rent",
      });
    }

    // Update the product
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, openToRent: "Yes" },
      {
        $set: {
          ...updatedData,
          // pricePerHour: finalPricePerHour,
          deposit: finalDeposit,
        },
      },
      { new: true, runValidators: true }
    )
      .populate("condition")
      .populate("size")
      .populate("admin")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("category")
      .populate("brand")
      .populate("coupon");

    if (!updatedProduct) {
      return res.status(404).json({
        message:
          "Rental product not found or you do not have permission to edit this product",
      });
    }

    // Update or create the related listing
    const existingListing = await Listing.findOne({ product: productId });
    if (existingListing) {
      existingListing.updatedAt = Date.now();
      existingListing.approved = false;
      await existingListing.save();
    } else {
      const newListing = new Listing({
        listingType: updatedProduct.productType,
        product: productId,
        updatedAt: Date.now(),
      });
      await newListing.save();
    }

    res.status(200).json({
      message: "Rental product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Edit Rental Product Error:", error.message);
    res.status(500).json({
      message: "Failed to update rental product",
      error: error.message,
    });
  }
};

// Admin: Delete Rental Product
exports.deleteRentalProduct = async (req, res) => {
  const { productId } = req.params;

  try {
    const product = await Product.findOneAndDelete({
      _id: productId,
      openToRent: "Yes",
    });

    if (!product) {
      return res.status(404).json({
        message: "Rental product not found",
      });
    }

    res.status(200).json({ message: "Rental product deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete rental product",
      error: error.message,
    });
  }
};

exports.getCart = async (req, res) => {
  const userId = req.user._id;
  try {
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Populate the cart with product data and related fields
    const populatedCart = await Product.find({ _id: { $in: user.cart } })
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("category")
      .populate("brand")
      .populate("coupon")
      .exec();

    return res.status(200).json({
      cart: populatedCart,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to retrieve cart",
      error: error.message,
    });
  }
};

exports.getAllProducts = async (req, res) => {
  try {
    const { search = "", limit, page = 1 } = req.query;

    // Make sure to import mongoose
    const mongoose = require("mongoose");

    // Base query: only accepted products
    const baseQuery = {
      "approval.status": "Accepted",
    };

    // First, let's check if we need to search in brands
    let brandIds = [];
    if (search) {
      const searchRegex = new RegExp(search, "i");
      // Find brands matching the search term
      const matchingBrands = await mongoose
        .model("Brand")
        .find({
          brandName: { $regex: searchRegex },
        })
        .select("_id");

      brandIds = matchingBrands.map((brand) => brand._id);

      // Add search conditions to baseQuery
      baseQuery.$or = [
        { name: { $regex: searchRegex } },
        { "category.categoryName": { $regex: searchRegex } },
        { "category.subCategoryName": { $regex: searchRegex } },
        { "seller.username": { $regex: searchRegex } },
      ];

      // Add brand IDs to the search if any were found
      if (brandIds.length > 0) {
        baseQuery.$or.push({ brand: { $in: brandIds } });
      }
    }

    // Build base Mongoose query
    let productQuery = Product.find(baseQuery)
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("warehouse")
      .populate("color")
      .populate("brand")
      .populate("orders")
      .populate("coupon")
      .populate("rent.rentedBy");

    // Apply pagination if limit is provided
    if (limit && !isNaN(limit)) {
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const skip = (pageNum - 1) * limitNum;

      productQuery = productQuery.skip(skip).limit(limitNum);

      // Execute query with pagination
      const products = await productQuery;

      // Get total count for pagination info
      const totalCount = await Product.countDocuments(baseQuery);
      const totalPages = Math.ceil(totalCount / limitNum);

      // Return response with pagination metadata
      return res.status(200).json({
        products,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalItems: totalCount,
          hasMore: pageNum < totalPages,
        },
      });
    } else {
      // If no limit provided, return all products
      const products = await productQuery;

      // Return all products without pagination
      return res.status(200).json(products);
    }
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

exports.getProductsByBrand = async (req, res) => {
  try {
    const { brandId, brandName, limit, page = 1 } = req.query;

    if (!brandId && !brandName) {
      return res
        .status(400)
        .json({ message: "Please provide either brandId or brandName." });
    }

    let brand;

    // Fetch brand by ID or Name
    if (brandId) {
      brand = await mongoose.model("Brand").findById(brandId);
    } else if (brandName) {
      brand = await mongoose.model("Brand").findOne({
        brandName: { $regex: new RegExp(brandName, "i") },
      });
    }

    if (!brand) {
      return res.status(404).json({ message: "Brand not found." });
    }

    const baseQuery = {
      brand: brand._id,
      "approval.status": "Accepted",
    };

    let productQuery = Product.find(baseQuery)
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("brand")
      .populate("orders")
      .populate("coupon")
      .populate("rent.rentedBy");

    // Pagination
    if (limit && !isNaN(limit)) {
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const skip = (pageNum - 1) * limitNum;

      productQuery = productQuery.skip(skip).limit(limitNum);

      const products = await productQuery;
      const totalCount = await Product.countDocuments(baseQuery);
      const totalPages = Math.ceil(totalCount / limitNum);

      return res.status(200).json({
        products,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalItems: totalCount,
          hasMore: pageNum < totalPages,
        },
      });
    } else {
      const products = await productQuery;
      return res.status(200).json(products);
    }
  } catch (error) {
    console.error("Error fetching products by brand:", error);
    return res.status(500).json({
      message: "Failed to fetch products by brand",
      error: error.message,
    });
  }
};

exports.getAllProductsForAdmin = async (req, res) => {
  try {
    // No filtering — fetch all products
    const products = await Product.find()
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("warehouse")
      .populate("brand")
      .populate("orders")
      .populate("coupon")
      .populate("rent.rentedBy");
    // Return all products
    return res.status(200).send(products);
  } catch (error) {
    console.log("Error fetching products:", error);
    res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

exports.getPendingProducts = async (req, res) => {
  try {
    const filter = { "approval.status": { $in: ["Pending", "Rejected"] } };

    const products = await Product.find(filter)
      .lean()
      .populate("seller", "name username avatar _id followers following")
      .populate("condition")
      .populate("size")
      .populate("pickupAddress")
      .populate("color")
      .populate("category")
      .populate("brand")
      .populate("orders")
      .populate("coupon")
      .populate("rent.rentedBy"); // nested populate for rent

    res.status(200).json({
      message: "Products fetched successfully",
      products,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};


exports.getProductsByUser = async (req, res) => {
  try {
    const ID = req.params.Id;

    // Validate ID
    if (!mongoose.Types.ObjectId.isValid(ID)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const products = await Product.find({ seller: ID })
      .populate("condition")
      .populate("size")
      .populate("color")
      .populate("brand")
      .populate("pickupAddress")
      .populate("coupon")
      .populate("seller")
      .populate("admin");

    if (!products || products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No products found for this user",
      });
    }

    res.status(200).json({
      message: "Products fetched successfully",
      products: products,
    });
  } catch (error) {
    console.error("Get Products By User Error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch products for user",
      error: error.message,
    });
  }
};

exports.getProductDetails = async (req, res) => {
  const { productId } = req.params;
  const userId = req.user ? req.user._id : null;

  try {
    const product = await Product.findById(productId)
      .populate("seller") // Populate seller details
      .populate("condition") // Populate condition details
      .populate("size") // Populate size details
      .populate("color") // Populate color details
      .populate("category") // Populate category details
      .populate("brand") // Populate brand details
      .populate("pickupAddress") // Populate pickup address details
      .populate({
        path: "seller",
        populate: {
          path: "products",
          select: "approval", // jo fields chahiye sirf wo hi select karo
        },
      })
      .lean();
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    let finalPrice = product.price; // Default price

    if (userId) {
      // Check if this user has an accepted offer for this product and populate necessary fields
      const acceptedOffer = await Offer.findOne({
        product: productId,
        buyer: userId,
        status: "Accepted",
      })
        .populate("product") // Populate the product details related to the offer
        .populate("buyer") // Populate the buyer details
        .populate("seller"); // Populate the seller details

      if (acceptedOffer) {
        finalPrice = acceptedOffer.offerPrice; // Show the accepted offer price
      }
    }

    // Fetch recommended products with the same category and subCategory
    const recommendedProducts = await Product.find({
      _id: { $ne: productId }, // Exclude the current product
      category: product.category,
      subCategory: product.subCategory,
    })
      .limit(5) // Limit to 5 recommended products
      .populate("seller") // Populate seller details for recommended products
      .populate("condition") // Populate condition details for recommended products
      .populate("size") // Populate size details for recommended products
      .populate("color") // Populate color details for recommended products
      .populate("category") // Populate category details for recommended products
      .populate("brand") // Populate brand details for recommended products
      .populate("pickupAddress") // Populate pickup address details for recommended products
      .lean();

    res.status(200).json({
      message: "Product details fetched successfully",
      product: { ...product, price: finalPrice }, // Update price for the user
      recommendedProducts,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch product details",
      error: error.message,
    });
  }
};

/*api for app* */

exports.getProductDetailsForApp = async (req, res) => {
  const { productId } = req.params;
  console.log("productId", productId);

  try {
    // First get the product without population to check its fields
    let product = await Product.findById(productId).lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Define a helper function to check valid ObjectIds
    const isValidObjectId = (id) => {
      return id && mongoose.Types.ObjectId.isValid(id);
    };

    // Clean up invalid ObjectId fields before populate
    const populateFields = [
      "condition",
      "size",
      "seller",
      "pickupAddress",
      "color",
      "category",
      "brand",
      "orders",
      "coupon",
    ];

    // Dynamically build populate options for valid ObjectId fields
    const populateOptions = populateFields
      .filter((field) => {
        const value = product[field];
        return (
          value &&
          (isValidObjectId(value) ||
            (Array.isArray(value) &&
              value.length > 0 &&
              value.every(isValidObjectId)))
        );
      })
      .map((field) => ({
        path: field,
        options: { strictPopulate: false },
      }));

    // Handle nested populate separately
    if (product.rent?.rentedBy && isValidObjectId(product.rent.rentedBy)) {
      populateOptions.push({
        path: "rent.rentedBy",
        options: { strictPopulate: false },
      });
    }

    // Re-query with population
    product = await Product.findById(productId)
      .populate(populateOptions)
      .lean();

    // Add seller details with following/followers if seller is a valid ObjectId
    if (product.seller && isValidObjectId(product.seller)) {
      product = await Product.findById(productId)
        .populate(populateOptions)
        .populate({
          path: "seller",
          populate: [{ path: "following" }, { path: "followers" }],
          options: { strictPopulate: false },
        })
        .lean();
    }

    // --- Recommendation logic ---
    const recommendedProducts = await Product.find({
      // _id: { $ne: productId },
      // category: isValidObjectId(product.category) ? product.category : null,
      // subCategory: product.subCategory,
      "category.parentCategory": product.category.parentCategory,
      "category.categoryName": product.category.categoryName,
      "category.subCategoryName": product.category.subCategoryName,
    })
      .limit(5)
      .populate(populateOptions.filter((opt) => opt.path !== "seller"))
      .populate("seller")
      .lean();

    res.status(200).json({
      message: "Product details fetched successfully",
      product,
      recommendedProducts,
    });
  } catch (error) {
    console.error("Error fetching product details:", error);
    res.status(500).json({
      message: "Error fetching product details",
      error: error.message,
    });
  }
};

exports.getSimilarProducts = async (req, res) => {
  try {
    const { productId } = req.params;

    // Step 1: Find the current product
    const currentProduct = await Product.findById(productId);
    if (!currentProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    const { category, _id } = currentProduct;

    // Step 2: Find similar products based on only category
    const similarProducts = await Product.find({
      _id: { $ne: _id },
      category,
    })
      .limit(10)
      .populate({
        path: "seller",
        select: "name avatar _id",
      });

    // Step 3: Format the response
    const formatted = similarProducts.map((product) => ({
      productId: product._id,
      name: product.name,
      image: product.images[0] || null,
      price: product.price,
      openToRent: product.openToRent,
      seller: {
        userId: product.seller?._id,
        name: product.seller?.name,
        avatar: product.seller?.avatar,
      },
    }));

    return res.status(200).json({ similarProducts: formatted });
  } catch (error) {
    console.error("Error getting similar products:", error);
    return res.status(500).json({ message: "Server error", error });
  }
};


exports.editProduct = async (req, res) => {
  const { productId } = req.params;
  const updatedDetails = req.body;

  try {
    // Validate productId
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    let updatedData = { ...updatedDetails };

    // Process condition
    if (updatedDetails.condition) {
      if (
        typeof updatedDetails.condition === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.condition)
      ) {
        const existingCondition = await Condition.findOne({
          conditionName: updatedDetails.condition,
        });
        if (existingCondition) {
          updatedData.condition = existingCondition._id;
        } else {
          return res.status(400).json({
            message: `Condition "${updatedDetails.condition}" not found. Please use a valid condition ID or create the condition first.`,
          });
        }
      }
    }

    // Process size
    if (updatedDetails.size) {
      if (
        typeof updatedDetails.size === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.size)
      ) {
        const existingSize = await Size.findOne({
          sizeName: updatedDetails.size,
        });
        if (existingSize) {
          updatedData.size = existingSize._id;
        } else {
          return res.status(400).json({
            message: `Size "${updatedDetails.size}" not found. Please use a valid size ID or create the size first.`,
          });
        }
      }
    }

    // Process color
    if (updatedDetails.color) {
      if (
        typeof updatedDetails.color === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.color)
      ) {
        const existingColor = await Color.findOne({
          colorName: updatedDetails.color,
        });
        if (existingColor) {
          updatedData.color = existingColor._id;
        } else {
          return res.status(400).json({
            message: `Color "${updatedDetails.color}" not found. Please use a valid color ID or create the color first.`,
          });
        }
      }
    }

    // Process category
    if (updatedDetails.category) {
      if (typeof updatedDetails.category === "object") {
        const { parentCategory, categoryName, subCategoryName } =
          updatedDetails.category;

        const existingCategory = await Category.findOne({
          parentCategory,
          "categories.categoryName": categoryName,
          "categories.subCategories.subCategoryName": subCategoryName,
        });

        if (existingCategory) {
          updatedData.category = {
            parentCategory,
            categoryName,
            subCategoryName,
          };
        } else {
          return res.status(400).json({
            message: `Category with parentCategory: "${parentCategory}", categoryName: "${categoryName}", subCategoryName: "${subCategoryName}" not found.`,
          });
        }
      } else if (
        typeof updatedDetails.category === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.category)
      ) {
        const existingCategory = await Category.findOne({
          "categories.categoryName": updatedDetails.category,
        });
        if (existingCategory) {
          const matchedCategory = existingCategory.categories.find(
            (cat) => cat.categoryName === updatedDetails.category
          );
          updatedData.category = {
            parentCategory: existingCategory.parentCategory,
            categoryName: matchedCategory.categoryName,
            subCategoryName: "",
          };
        } else {
          return res.status(400).json({
            message: `Category "${updatedDetails.category}" not found. Please use a valid category or create it first.`,
          });
        }
      } else {
        const existingCategory = await Category.findById(
          updatedDetails.category
        );
        if (existingCategory) {
          const matchedCategory = existingCategory.categories[0];
          updatedData.category = {
            parentCategory: existingCategory.parentCategory,
            categoryName: matchedCategory.categoryName,
            subCategoryName:
              matchedCategory.subCategories[0]?.subCategoryName || "",
          };
        } else {
          return res.status(400).json({
            message: `Category with ID "${updatedDetails.category}" not found.`,
          });
        }
      }
    }

    // Process brand
    if (updatedDetails.brand) {
      if (
        typeof updatedDetails.brand === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.brand)
      ) {
        const existingBrand = await Brand.findOne({
          brandName: updatedDetails.brand,
        });
        if (existingBrand) {
          updatedData.brand = existingBrand._id;
        } else {
          return res.status(400).json({
            message: `Brand "${updatedDetails.brand}" not found. Please use a valid brand ID or create the brand first.`,
          });
        }
      }
    }

    // Process pickupAddress
    if (
      updatedDetails.pickupAddress &&
      typeof updatedDetails.pickupAddress === "object" &&
      !mongoose.Types.ObjectId.isValid(updatedDetails.pickupAddress)
    ) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const newAddress = new PickupAddress({
        ...updatedDetails.pickupAddress,
        seller: req.user._id,
      });
      const savedAddress = await newAddress.save();
      updatedData.pickupAddress = savedAddress._id;
    }

    // Process coupon
    if (updatedDetails.coupon) {
      let couponIds = [];
      if (Array.isArray(updatedDetails.coupon)) {
        for (const couponCode of updatedDetails.coupon) {
          if (
            typeof couponCode === "string" &&
            !mongoose.Types.ObjectId.isValid(couponCode)
          ) {
            const couponDoc = await Coupon.findOne({ code: couponCode });
            if (couponDoc) {
              couponIds.push(couponDoc._id);
            } else {
              return res.status(400).json({
                message: `Coupon code "${couponCode}" not found.`,
              });
            }
          } else if (mongoose.Types.ObjectId.isValid(couponCode)) {
            couponIds.push(couponCode);
          }
        }
        updatedData.coupon =
          couponIds.length > 0 ? couponIds : updatedDetails.coupon;
      }
    }

    // Fetch the existing product
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check if the user is the seller
    if (product.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You do not have permission to edit this product",
      });
    }

    // Determine final values for rental fields
    const finalPrice =
      updatedDetails.price !== undefined ? updatedDetails.price : product.price;
    const finalOpenToRent =
      updatedDetails.openToRent !== undefined
        ? updatedDetails.openToRent
        : product.openToRent;
    // const finalPricePerHour =
    //   updatedDetails.pricePerHour !== undefined
    //     ? updatedDetails.pricePerHour
    //     : product.pricePerHour;
    const finalDeposit =
      updatedDetails.deposit !== undefined
        ? updatedDetails.deposit
        : product.deposit;

    // Validate rental-specific rules
    if (finalOpenToRent === "Yes") {
      if (finalPrice <= 500) {
        return res.status(400).json({
          message:
            "Renting option is available only when the price of the product is above 500 AED",
        });
      }
      // if (!finalPricePerHour || finalPricePerHour <= 0) {
      //   return res.status(400).json({
      //     message:
      //       "A valid hourly rental price is required when item is available for rent",
      //   });
      // }
      if (!finalDeposit || finalDeposit <= 0) {
        return res.status(400).json({
          message:
            "A valid deposit amount is required when item is available for rent",
        });
      }
    }

    // Update the product
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, seller: req.user._id },
      {
        $set: {
          ...updatedData,
          // pricePerHour: finalPricePerHour,
          deposit: finalDeposit,
        },
      },
      { new: true, runValidators: true }
    )
      .populate("condition")
      .populate("size")
      .populate("admin")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("brand")
      .populate("coupon");

    if (!updatedProduct) {
      return res.status(404).json({
        message: "Product not found or you do not have permission to edit this product",
      });
    }

    // Update or create the related listing
    const existingListing = await Listing.findOne({
      product: productId,
      seller: req.user._id,
    });
    if (existingListing) {
      existingListing.updatedAt = Date.now();
      existingListing.approved = false;
      await existingListing.save();
    } else {
      const newListing = new Listing({
        listingType: updatedProduct.productType,
        seller: req.user._id,
        product: productId,
        updatedAt: Date.now(),
      });
      await newListing.save();
    }

    res.status(200).json({
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Edit Product Error:", error.message);
    res.status(500).json({
      message: "Failed to update product",
      error: error.message,
    });
  }
};

exports.admineditProduct = async (req, res) => {
  const { productId } = req.params;
  const updatedDetails = req.body;

  try {
    let updatedData = { ...updatedDetails };

    // Process condition
    if (updatedDetails.condition) {
      if (
        typeof updatedDetails.condition === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.condition)
      ) {
        const existingCondition = await Condition.findOne({
          conditionName: updatedDetails.condition,
        });
        if (existingCondition) {
          updatedData.condition = existingCondition._id;
        } else {
          return res.status(400).json({
            message: `Condition "${updatedDetails.condition}" not found. Please use a valid condition ID or create the condition first.`,
          });
        }
      }
    }

    // Process size
    if (updatedDetails.size) {
      if (
        typeof updatedDetails.size === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.size)
      ) {
        const existingSize = await Size.findOne({
          sizeName: updatedDetails.size,
        });
        if (existingSize) {
          updatedData.size = existingSize._id;
        } else {
          return res.status(400).json({
            message: `Size "${updatedDetails.size}" not found. Please use a valid size ID or create the size first.`,
          });
        }
      }
    }

    // Process color
    if (updatedDetails.color) {
      if (
        typeof updatedDetails.color === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.color)
      ) {
        const existingColor = await Color.findOne({
          colorName: updatedDetails.color,
        });
        if (existingColor) {
          updatedData.color = existingColor._id;
        } else {
          return res.status(400).json({
            message: `Color "${updatedDetails.color}" not found. Please use a valid color ID or create the color first.`,
          });
        }
      }
    }

    // Process category
    if (updatedDetails.category) {
      if (typeof updatedDetails.category === "object") {
        // Agar category ek object hai jisme parentCategory, categoryName, aur subCategoryName hai
        const { parentCategory, categoryName, subCategoryName } =
          updatedDetails.category;

        // Category collection me check karo
        const existingCategory = await Category.findOne({
          parentCategory,
          "categories.categoryName": categoryName,
          "categories.subCategories.subCategoryName": subCategoryName,
        });

        if (existingCategory) {
          updatedData.category = {
            parentCategory,
            categoryName,
            subCategoryName,
          };
        } else {
          return res.status(400).json({
            message: `Category with parentCategory: "${parentCategory}", categoryName: "${categoryName}", subCategoryName: "${subCategoryName}" not found.`,
          });
        }
      } else if (
        typeof updatedDetails.category === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.category)
      ) {
        // Agar category ek string hai (categoryName)
        const existingCategory = await Category.findOne({
          "categories.categoryName": updatedDetails.category,
        });
        if (existingCategory) {
          const matchedCategory = existingCategory.categories.find(
            (cat) => cat.categoryName === updatedDetails.category
          );
          updatedData.category = {
            parentCategory: existingCategory.parentCategory,
            categoryName: matchedCategory.categoryName,
            subCategoryName: "", // Default empty subCategoryName agar string input hai
          };
        } else {
          return res.status(400).json({
            message: `Category "${updatedDetails.category}" not found. Please use a valid category or create it first.`,
          });
        }
      } else {
        // Agar category ek valid ObjectId hai
        const existingCategory = await Category.findById(
          updatedDetails.category
        );
        if (existingCategory) {
          // ObjectId se category details extract karo
          const matchedCategory = existingCategory.categories[0]; // Assuming single category for simplicity
          updatedData.category = {
            parentCategory: existingCategory.parentCategory,
            categoryName: matchedCategory.categoryName,
            subCategoryName:
              matchedCategory.subCategories[0]?.subCategoryName || "",
          };
        } else {
          return res.status(400).json({
            message: `Category with ID "${updatedDetails.category}" not found.`,
          });
        }
      }
    }

    // Process brand
    if (updatedDetails.brand) {
      if (
        typeof updatedDetails.brand === "string" &&
        !mongoose.Types.ObjectId.isValid(updatedDetails.brand)
      ) {
        const existingBrand = await Brand.findOne({
          brandName: updatedDetails.brand,
        });
        if (existingBrand) {
          updatedData.brand = existingBrand._id;
        } else {
          return res.status(400).json({
            message: `Brand "${updatedDetails.brand}" not found. Please use a valid brand ID or create the brand first.`,
          });
        }
      }
    }

    // Process pickupAddress
    if (
      updatedDetails.pickupAddress &&
      typeof updatedDetails.pickupAddress === "object" &&
      !mongoose.Types.ObjectId.isValid(updatedDetails.pickupAddress)
    ) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const newAddress = new PickupAddress({
        ...updatedDetails.pickupAddress,
        admin: product.admin,
        seller: product.seller,
      });
      const savedAddress = await newAddress.save();
      updatedData.pickupAddress = savedAddress._id;
    }

    // Process coupon
    if (updatedDetails.coupon) {
      let couponIds = [];
      if (Array.isArray(updatedDetails.coupon)) {
        for (const couponCode of updatedDetails.coupon) {
          if (
            typeof couponCode === "string" &&
            !mongoose.Types.ObjectId.isValid(couponCode)
          ) {
            const couponDoc = await Coupon.findOne({ code: couponCode });
            if (couponDoc) {
              couponIds.push(couponDoc._id);
            } else {
              return res.status(400).json({
                message: `Coupon code "${couponCode}" not found.`,
              });
            }
          } else if (mongoose.Types.ObjectId.isValid(couponCode)) {
            couponIds.push(couponCode);
          }
        }
        updatedData.coupon =
          couponIds.length > 0 ? couponIds : updatedDetails.coupon;
      }
    }

    // Fetch the existing product
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Determine final values
    const finalPrice =
      updatedDetails.price !== undefined ? updatedDetails.price : product.price;
    const finalOpenToRent =
      updatedDetails.openToRent !== undefined
        ? updatedDetails.openToRent
        : product.openToRent;
    const finalPricePerDay =
      updatedDetails.pricePerDay !== undefined
        ? updatedDetails.pricePerDay
        : product.pricePerDay;
    // const finalPricePerHour =
    //   updatedDetails.pricePerHour !== undefined
    //     ? updatedDetails.pricePerHour
    //     : product.pricePerHour;
    const finalDeposit =
      updatedDetails.deposit !== undefined
        ? updatedDetails.deposit
        : product.deposit;

    // Validate rental-specific rules
    if (finalOpenToRent === "Yes") {
      if (finalPrice <= 500) {
        return res.status(400).json({
          message:
            "Renting option is available only when the price of the product is above 500 AED",
        });
      }

      if (!finalPricePerDay || finalPricePerDay <= 0) {
        return res.status(400).json({
          message:
            "A valid daily rental price is required when item is available for rent",
        });
      }

      // if (!finalPricePerHour || finalPricePerHour <= 0) {
      //   return res.status(400).json({
      //     message:
      //       "A valid hourly rental price is required when item is available for rent",
      //   });
      // }

      if (!finalDeposit || finalDeposit <= 0) {
        return res.status(400).json({
          message:
            "A valid deposit amount is required when item is available for rent",
        });
      }
    }

    // Update the product
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: productId },
      {
        $set: {
          ...updatedData,
          // pricePerHour: finalPricePerHour,
          deposit: finalDeposit,
        },
      },
      { new: true, runValidators: true }
    )
      .populate("condition")
      .populate("size")
      .populate("admin")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("brand")
      .populate("coupon");

    if (!updatedProduct) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    // Update or create the related listing
    const existingListing = await Listing.findOne({ product: productId });
    if (existingListing) {
      existingListing.updatedAt = Date.now();
      existingListing.approved = false;
      await existingListing.save();
    } else {
      const newListing = new Listing({
        listingType: updatedProduct.productType,
        product: productId,
        updatedAt: Date.now(),
      });
      await newListing.save();
    }

    res.status(200).json({
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Admin Edit Product Error:", error.message);
    res.status(500).json({
      message: "Failed to update product",
      error: error.message,
    });
  }
};

exports.filterProducts = async (req, res) => {
  try {
    const { parentCategory, categoryName, subCategoryName } = req.query;

    // Build dynamic query
    const query = {};

    if (parentCategory) query["category.parentCategory"] = parentCategory;
    if (categoryName) query["category.categoryName"] = categoryName;
    if (subCategoryName) query["category.subCategoryName"] = subCategoryName;

    const products = await Product.find(query)
      .populate("brand color size condition seller")
      .sort({ createdAt: -1 }); // Optional: newest first

    res.status(200).json({ success: true, data: products });
  } catch (error) {
    console.error("Error filtering products:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.getApprovalpendingProducts = async (req, res) => {
  try {
    const products = await Product.find({ "approval.status": "Pending" });
    if (products && products.length > 0) {
      res.status(200).json({
        message: "Products fetched successfully",
        products,
      });
    } else {
      res.status(404).json({
        message: "No products with pending approval found",
      });
    }
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

exports.approveProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const { status, reason } = req.body;
    const adminId = req.admin?._id;

    if (!adminId) {
      return res
        .status(401)
        .json({ message: "Unauthorized. Admin not found." });
    }

    // ✅ Include "Pending" in allowed statuses
    if (!["Accepted", "Rejected", "Pending"].includes(status)) {
      return res.status(400).json({ message: "Invalid approval status" });
    }

    // Find the product
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Update product approval status
    product.approval.status = status;
    product.approval.reason = reason || "";
    product.approval.updatedAt = Date.now();
    await product.save();

    // Create notification for the product owner
    try {
      await createProductApprovalNotification(
        productId,
        status,
        reason,
        adminId
      );
    } catch (notificationError) {
      console.error("Failed to create notification:", notificationError);
      // Do not block the main flow if notification fails
    }

    res.status(200).json({
      message: "Product updated successfully",
      product,
      notificationSent: true,
    });
  } catch (error) {
    console.error("Error approving product:", error);
    res.status(500).json({
      message: "Failed to approve product",
      error: error.message,
    });
  }
};

exports.deleteProduct = async (req, res) => {
  const { productId } = req.params;
  const userId = req.user._id;
  try {
    const product = await Product.findOneAndDelete({
      _id: productId,
      seller: userId,
    });
    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete product", error });
  }
};

exports.deleteadminProduct = async (req, res) => {
  const { productId } = req.params;

  // Log the productId for debugging
  console.log("Received Product ID:", productId);

  // Validate productId
  if (!productId) {
    return res.status(400).json({ message: "Product ID is required" });
  }

  try {
    const product = await Product.findOneAndDelete({ _id: productId });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ message: "Failed to delete product", error });
  }
};

exports.saveProduct = async (req, res) => {
  const { productId } = req.params;
  const userId = req.user._id;

  try {
    const user = await User.findById(userId);

    if (user?.savedProducts.includes(productId)) {
      return res.status(400).json({ message: "Product is already Saved" });
    }

    user?.savedProducts.push(productId);

    await user.save();

    return res
      .status(201)
      .json({ message: "Product is saved", savedProducts: user.savedProducts });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to Save product",
      error: error.message,
    });
  }
};

exports.toggleLikeProduct = async (req, res) => {
  const userId = req.user._id;

  const { productId } = req.params;

  try {
    const user = await User.findById(userId);
    const product = await Product.findById(productId);

    if (!user || !product) {
      return res.status(404).json({ message: "User or Product not found" });
    }

    const alreadyLiked = user.likedProducts.includes(productId);

    if (alreadyLiked) {
      // Unlike product
      user.likedProducts = user.likedProducts.filter(
        (id) => !id.equals(productId)
      );
      product.likesCount -= 1;
      await user.save();
      await product.save();
      return res.status(200).json({ message: "Product unliked successfully" });
    }

    // Like product
    user.likedProducts.push(productId);
    product.likesCount += 1;

    await user.save();
    await product.save();

    return res
      .status(200)
      .json({
        message: "Product liked successfully",
        likesCount: product.likesCount,
      });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addToWishlist = async (req, res) => {
  const { productId } = req.params;
  const userId = req.user._id;
  console.log("Product ID:", userId);
  try {
    const user = await User.findById(userId);
    console.log("User:", user);

    if (user.wishlist.includes(productId)) {
      return res
        .status(400)
        .json({ message: "Product is already in wishlist" });
    }

    user.wishlist.push(productId);

    await user.save();

    return res
      .status(201)
      .json({ message: "Product added to wishlist", wishlist: user.wishlist });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to add product to wishlist",
      error: error.message,
    });
  }
};

exports.removeFromWishlist = async (req, res) => {
  const { productId } = req.params;
  const userId = req.user._id;

  try {
    const user = await User.findById(userId).populate("wishlist"); // Populate wishlist with product details

    const productIndex = user.wishlist.findIndex(
      (product) => product._id.toString() === productId
    );

    if (productIndex === -1) {
      return res.status(400).json({ message: "Product not found in wishlist" });
    }

    // Remove product from wishlist
    user.wishlist.splice(productIndex, 1);
    await user.save();

    // Re-populate the updated wishlist
    const updatedUser = await User.findById(userId).populate("wishlist");

    return res.status(200).json({
      message: "Product removed from wishlist",
      wishlist: updatedUser.wishlist, // Send populated wishlist
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to remove product from wishlist",
      error: error.message,
    });
  }
};

exports.getWishlist = async (req, res) => {
  const userId = req.user._id;
  try {
    const user = await User.findById(userId).populate({
      path: "wishlist",
      populate: [
        { path: "condition" },
        { path: "size" },
        { path: "seller" },
        { path: "pickupAddress" },
        { path: "color" },
        { path: "category" },
        { path: "brand" },
        { path: "orders" },
        { path: "coupon" },
        { path: "rent.rentedBy" }, // nested populate
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      wishlist: user.wishlist,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to retrieve wishlist",
      error: error.message,
    });
  }
};

exports.addToCart = async (req, res) => {
  const { productId } = req.params;

  // Ensure user is authenticated
  if (!req.user) {
    return res.status(400).json({ message: "User not authenticated" });
  }

  const userId = req.user._id;
  try {
    const user = await User.findById(userId);

    // Check if product is already in cart
    if (user.cart.includes(productId)) {
      return res.status(400).json({ message: "Product is already in cart" });
    }

    // Remove product from wishlist if it exists there
    const wishlistIndex = user.wishlist.indexOf(productId);
    if (wishlistIndex !== -1) {
      user.wishlist.splice(wishlistIndex, 1);
    }

    // Add product to cart
    user.cart.push(productId);
    await user.save();

    // Fetch the product and populate fields
    const populatedCart = await Product.find({ _id: { $in: user.cart } })
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("category")
      .populate("brand")
      .populate("coupon")
      .exec();

    // Send response with populated product data
    return res.status(201).json({
      message: "Product added to cart",
      cart: populatedCart,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to add product to cart",
      error: error.message,
    });
  }
};

exports.removeFromCart = async (req, res) => {
  const { productId } = req.params;
  const userId = req.user._id;
  const { addBackToWishlist } = req.body;

  try {
    const user = await User.findById(userId).populate("cart"); // Populate cart with product details

    const productIndex = user.cart.findIndex(
      (product) => product._id.toString() === productId
    );
    if (productIndex === -1) {
      return res.status(400).json({ message: "Product not found in cart" });
    }

    // Remove product from cart
    user.cart.splice(productIndex, 1);

    // Optionally add product back to wishlist
    if (addBackToWishlist) {
      if (!user.wishlist.includes(productId)) {
        user.wishlist.push(productId);
      }
    }

    await user.save();

    // Re-populate the updated cart to send back populated data
    const updatedUser = await User.findById(userId).populate("cart");

    return res.status(200).json({
      message: "Product removed from cart",
      cart: updatedUser.cart, // Send populated cart
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to remove product from cart",
      error: error.message,
    });
  }
};

// this important to add rent to product
// exports.addRent = async (req, res) => {
//   const { productId } = req.params;
//   const userId = req.user._id;

//   try {
//     const product = await Product.findById(productId);
//     if (!product) return res.status(404).json({ message: "Product not found" });

//     product.rent.push({ rentedBy: userId, ...req.body });
//     await product.save();

//     res.status(200).json({ message: "Rent added successfully" });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// };

exports.addRent = async (req, res) => {
  const { productId } = req.params;
  const userId = req.user._id;

  try {
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    if (product.openToRent !== "Yes") {
      return res
        .status(400)
        .json({ message: "This product is not available for rent" });
    }

    const { startDate, endDate, orderId } = req.body;

    // Validate rental details
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start date and end date are required for rental" });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start >= end) {
      return res
        .status(400)
        .json({ message: "End date must be after start date" });
    }

    // Validate orderId
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: "Valid order ID is required" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (
      !order.products.some(
        (p) => p.product.toString() === productId && p.isRental
      )
    ) {
      return res
        .status(400)
        .json({ message: "Order does not include this product as a rental" });
    }

    // Check for overlapping rentals
    const existingRentals = product.rent.filter(
      (r) =>
        r.status === "Active" &&
        new Date(r.startDate) <= end &&
        new Date(r.endDate) >= start
    );

    if (existingRentals.length > 0) {
      return res
        .status(400)
        .json({ message: "Product is already rented for the selected period" });
    }

    // Add rental entry
    product.rent.push({
      rentedBy: userId,
      startDate,
      endDate,
      order: orderId,
      status: "Active",
    });

    await product.save();

    res.status(200).json({ message: "Rent added successfully", product });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to add rent", error: error.message });
  }
};

exports.checkAvailability = async (req, res) => {
  try {
    const { productId, startDate, endDate } = req.body;

    if (!productId || !startDate || !endDate) {
      return res.status(400).json({
        available: false,
        message: "Product ID, start date, and end date are required",
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        available: false,
        message: "Product not found",
      });
    }

    // Check if product is available for rental
    if (product.openToRent !== "Yes") {
      return res.status(400).json({
        available: false,
        message: "Product is not available for rental",
      });
    }

    // Check price requirement
    if (product.price <= 500) {
      return res.status(400).json({
        available: false,
        message: "Product price must be above 500 AED for rental",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Validate dates
    const now = new Date();
    if (start < now) {
      return res.status(400).json({
        available: false,
        message: "Start date cannot be in the past",
      });
    }

    if (end <= start) {
      return res.status(400).json({
        available: false,
        message: "End date must be after start date",
      });
    }

    // Check for conflicting rentals with buffer time
    const bufferStart = new Date(start);
    bufferStart.setDate(bufferStart.getDate() - 1);

    const bufferEnd = new Date(end);
    bufferEnd.setDate(bufferEnd.getDate() + 1);

    const existingRentals = product.rent.filter(
      (rental) =>
        rental.status === "Active" &&
        new Date(rental.startDate) < bufferEnd &&
        new Date(rental.endDate) > bufferStart
    );

    if (existingRentals.length > 0) {
      const conflictingRental = existingRentals[0];
      return res.status(400).json({
        available: false,
        message: `Product is already rented from ${new Date(
          conflictingRental.startDate
        ).toLocaleDateString()} to ${new Date(
          conflictingRental.endDate
        ).toLocaleDateString()}. Please choose different dates with at least 1 day gap.`,
        conflictingPeriods: existingRentals.map((r) => ({
          start: r.startDate,
          end: r.endDate,
        })),
      });
    }

    res.json({
      available: true,
      message: "Product is available for the selected dates",
    });
  } catch (error) {
    console.error("Availability check error:", error);
    res.status(500).json({
      available: false,
      message: "Error checking availability",
      error: error.message,
    });
  }
};

exports.addOffer = async (req, res) => {
  const { productId } = req.params;
  try {
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    product.offers.push({
      ...req.body,
      user: req.user._id,
      product: productId,
      offeredAt: Date.now(),
    });
    await product.save();

    res.status(200).json({ message: "Offer added successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllUserOffers = async (req, res) => {
  const userId = req.user._id;
  try {
    const user = await User.findById(userId)
      .populate("products")
      .select("products");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const products = await Product.find({ _id: { $in: user.products } })
      .populate("offers.user", "name email")
      .select("offers name");

    const allOffers = products.reduce((offers, product) => {
      return offers.concat(
        product.offers.map((offer) => ({
          ...offer.toObject(),
          productId: product._id,
          productName: product.name,
        }))
      );
    }, []);

    res.status(200).json({
      offers: allOffers,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getFollowingProducts = async (req, res) => {
  try {
    // Get the user's following list
    const user = await User.findById(req.user.id).select("following");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Get all products from sellers the user is following
    const products = await Product.find({
      seller: { $in: user.following },
    })
      .populate("seller") // Populate seller's name and avatar
      .populate("category") // Populate category's name
      .populate("condition") // Populate condition
      .populate("size") // Populate size
      .populate("pickupAddress") // Populate pickup address
      .populate("color") // Populate color
      .populate("brand") // Populate brand
      .populate("orders") // Populate orders
      .populate("coupon") // Populate coupon
      .populate("rent.rentedBy") // Populate rent details and who rented the product
      .sort({ createdAt: -1 }); // Sort products by creation date in descending order

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Error fetching following products:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching products from followed sellers",
      error: error.message,
    });
  }
};

exports.getProductsFromFollowedUsers = async (req, res) => {
  try {
    const userId = req.user.id;
    const currentUser = await User.findById(userId).select("following");

    if (!currentUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const followingIds = currentUser.following;

    if (!followingIds.length) {
      return res.status(200).json({
        success: true,
        message: "You are not following any users",
        data: { products: [] },
      });
    }

    const followedUsersProducts = await Product.find({
      seller: { $in: followingIds },
      "approval.status": "Accepted",
    })
      .populate("condition")
      .populate("size")
      .populate("seller")
      .populate("pickupAddress")
      .populate("color")
      .populate("category")
      .populate("brand")
      .populate("orders")
      .populate("coupon")
      .populate({
        path: "rent",
        populate: { path: "rentedBy" },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      products: followedUsersProducts,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve products from followed users",
      error: error.message,
    });
  }
};

exports.getSavedProducts = async (req, res) => {
  try {
    // Get user ID from the authenticated request
    const userId = req.user._id;

    // Find the user and populate their saved products
    const user = await User.findById(userId)
      .select("savedProducts")
      .populate({
        path: "savedProducts",
        populate: [
          { path: "condition" },
          { path: "size" },
          { path: "seller" },
          { path: "pickupAddress" },
          { path: "color" },
          { path: "brand" },
          { path: "orders" },
          { path: "coupon" },
          { path: "rent.rentedBy" },
        ],
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      count: user.savedProducts.length,
      data: user.savedProducts,
    });
  } catch (error) {
    console.log("Internal server Error", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch saved products",
      error: error.message,
    });
  }
};

exports.getOnSaleProducts = async (req, res) => {
  try {
    // Find products that have a discounted price or a sale flag
    const products = await Product.find({
      $or: [{ onSale: true }, { discountPercentage: { $gt: 0 } }],
    })
      .populate("seller", "name avatar")
      .populate("category", "name")
      .sort({ discountPercentage: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Error fetching on-sale products:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching on-sale products",
      error: error.message,
    });
  }
};

exports.getTopBrandProducts = async (req, res) => {
  try {
    // Get products that are marked as top brand products
    const products = await Product.find({ isTopBrand: true })
      .populate("seller", "name avatar")
      .populate("category", "name")
      .populate("brand", "name logo") // Optional: still populate brand info if available
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Error fetching top brand products:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching top brand products",
      error: error.message,
    });
  }
};
