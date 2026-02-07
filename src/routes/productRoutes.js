const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const { auth } = require("../middlewares/auth");
const { adminPermissionCheck } = require("../middlewares/adminPermissionCheck");
const listingController = require("../controllers/listingController");
const { adminauth } = require("../middlewares/adminAuth");


router.get("/products", productController.getAllProducts);



router.get("/products/by-brand", productController.getProductsByBrand);


router.get("/products/admin", productController.getAllProductsForAdmin);

router.post('/product/check-availability', auth, productController.checkAvailability);

router.get("/product/savedproducts", auth, productController.getSavedProducts);
router.post("/user/product/add", auth, productController.addProductUser);
router.post("/admin/product/add", adminauth, productController.addProductAdmin);

router.get("/products/pending", productController.getPendingProducts);
// router.get("/products", productController.getProductsByUser);
router.get("/product/:productId", auth, productController.getProductDetails);
router.get("/products/getProductsByUser/:Id", productController.getProductsByUser);
// router.get("/product/:productId", auth, productController.getProductDetails);
router.get("/productlist/:productId", productController.getProductDetailsForApp);

router.get("/similar/:productId", productController.getSimilarProducts);

router.get("/filter", productController.filterProducts);



// router.patch("/product/edit/:productId", adminPermissionCheck(["edit-product"]), productController.admineditProduct);
router.patch(
  "/product/edit/:productId",
  // adminPermissionCheck(["edit-product"]),
  productController.admineditProduct
);
router.patch("/product/:productId", auth, productController.editProduct);

router.patch(
  "/approveproduct/:productId",
    adminauth,
  productController.approveProduct
);

router.patch(
  "/approveproduct/:productId",
  // adminPermissionCheck(["accept-product"]),
  listingController.approveProduct
);
router.patch(
  "/rejectproduct/:productId",
  // adminPermissionCheck(["reject-product"]),
  listingController.rejectProduct
);
router.get(
  "/getApprovalpendingProducts",
  productController.getApprovalpendingProducts
);

router.delete(
  "/product/delete/:productId",
  auth,
  productController.deleteProduct
);

router.delete(
  "/product/admin-product/delete/:productId",
  // adminPermissionCheck(["delete-product"]),
  productController.deleteadminProduct
);

router.post(
  "/product/toggleLikeProduct/:productId",
  auth,
  productController.toggleLikeProduct
);

// router.delete(
//   "/product/like/:productId",

//   productController.unlike
// );

router.post(
  "/product/savedproducts/:productId",
  auth,
  productController.saveProduct
);

router.post(
  "/product/wishlist/:productId",
  auth,
  productController.addToWishlist
);

router.get("/product/get/cart", auth, productController.getCart);

router.get("/product/get/wishlist", auth, productController.getWishlist);

router.post("/product/add/cart/:productId", auth, productController.addToCart);

router.post("/product/rent/:productId", auth, productController.addRent);

router.post("/product/offer/:productId", auth, productController.addOffer);

router.get("/product/offer/get", auth, productController.getAllUserOffers);



router.get('/products/following', auth, productController.getFollowingProducts);

router.get("/products/followingSeller", auth, productController.getProductsFromFollowedUsers);

router.get('/products/on-sale', productController.getOnSaleProducts);

router.get('/products/top-brands', productController.getTopBrandProducts);

router.delete(
  "/product/wishlist/:productId",
  auth,
  productController.removeFromWishlist
);

router.delete(
  "/product/cart/:productId",
  auth,
  productController.removeFromCart
);

// Rental Products Routes
router.get("/rental-products", productController.getRentalProducts);
router.get("/rental-product/:productId", productController.getRentalProductDetails);

// Admin Rental Products Routes
router.get(
  "/admin/rental-products",
  // adminPermissionCheck(["view-rental-products"]),
  productController.getAllRentalProducts
);
router.patch(
  "/admin/rental-product/edit/:productId",
  // adminPermissionCheck(["edit-rental-product"]),
  productController.editRentalProduct
);
router.delete(
  "/admin/rental-product/delete/:productId",
  // adminPermissionCheck(["delete-rental-product"]),
  productController.deleteRentalProduct
);

module.exports = router;
