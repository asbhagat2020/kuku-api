const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const connectDB = require("./config/db");


dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Raw body required only for Stripe webhook
const { handleWebhook } = require("./controllers/paymentController");
app.post("/api/webhook", express.raw({ type: 'application/json' }), handleWebhook); // ✅ mount early

// Middlewares AFTER webhook route
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// CORS
const config = {
  origin: "*",
  methods: "GET, HEAD, POST, DELETE, PUT, PATCH",
  credentials: true,
  allowedHeaders: "*",
};

// const config = {
//   origin: ["http://localhost:3001", "https://kuku.moshimoshi.cloud", "https://kuku-admin.moshimoshi.cloud", "http://localhost:3000"],
//   methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
//   credentials: true,
//   allowedHeaders: ["Content-Type", "Authorization"],
// };


app.use(cors(config));

app.use(helmet());
app.use(morgan("combined"));

// Routes
const authRoutes = require("./routes/authRoutes");
const roleRoutes = require("./routes/roleRoutes");
const productRoutes = require("./routes/productRoutes");
const profileRoutes = require("./routes/profileRoutes");
const purchaseRoutes = require("./routes/purchaseRoutes");
const orderRoutes = require("./routes/orderRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const couponRoutes = require("./routes/Admin/couponRoutes");
const categoryListRouter = require("./routes/Admin/categoryListRouter");
const kukuitRoutes = require("./routes/kukuitRoutes");
const addressRoutes = require("./routes/addressRoutes");
const pickupRoutes = require("./routes/pickupRoutes");
const adminAuthRoutes = require("./routes/Admin/adminauthRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const permissionRoutes = require("./routes/permissionRoutes");
const offerRoutes = require("./routes/offerRoutes");
const RequirementRoutes = require("./routes/RequirementRoutes");
const agentRoutes = require("./routes/agentRoutes");
const giveawayRoutes = require("./routes/giveawayRoutes");
const loginRoutes = require("./routes/appLoginRoutes");
const bannerRoutes = require("./routes/bannerRoutes");
const homepageBannerRoutes = require("./routes/homepageBannerRoutes");
const brandsRoutes = require("./routes/brandsRoutes");
const colorsRoutes = require("./routes/colorsRoutes");
const conditionsRoutes = require("./routes/conditionsRoutes");
const sizesRoutes = require("./routes/sizesRoutes");
const complaintRoutes = require('./routes/complaintRoutes');
const wihshlistRouter = require("./routes/wishlist.routes");
const cartRouter = require("./routes/cartRoutes");
const shippingAddressRouter = require("./routes/shippingAddress.routes");
const billingAddressRouter = require("./routes/billingAddress.routes");
const paymentRouter = require("./routes/paymentRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const Co2Routes = require("./routes/co2Routes");
const ReviewRoutes = require("./routes/reviewRoutes");
const OfferNotificationRoutes = require("./routes/offerNotificationRoutes");
const GeocodeRoutes = require("./routes/geocodeRoutes");
const TranslationRoutes = require("./routes/translationRoutes");
const shipmentRoutes = require("./routes/shipmentRoutes");
const wareHouseRoutes = require("./routes/warehouseAddressRoutes");
const firebaseNotificationRoutes = require("./routes/firebaseNotificationRoutes");
const adminNotificationRoutes = require("./routes/adminNotificationRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/login", loginRoutes);
app.use("/api/role", roleRoutes);
app.use("/api", productRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/purchase", purchaseRoutes);
app.use("/api/order", orderRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/coupon", couponRoutes);
app.use("/api/category", categoryListRouter);
app.use("/api/kukuits", kukuitRoutes);
app.use("/api/admin", adminAuthRoutes);
app.use("/api/address", addressRoutes);
app.use("/api/pickup", pickupRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/permission", permissionRoutes);
app.use("/api/offer", offerRoutes);
app.use("/api/notification", notificationRoutes);
app.use('/api/offerNotify', OfferNotificationRoutes);
app.use("/api/requirement", RequirementRoutes);
app.use("/api/agents", agentRoutes);
app.use("/api/giveaways", giveawayRoutes);
app.use("/api/banner", bannerRoutes);
app.use("/api/homepagebanner", homepageBannerRoutes);
app.use("/api/comp", complaintRoutes);
app.use("/api/brands", brandsRoutes);
app.use("/api/colors", colorsRoutes);
app.use("/api/conditions", conditionsRoutes);
app.use("/api/sizes", sizesRoutes);
app.use("/api/wishlist", wihshlistRouter);
// app.use("/api/shippingAddress", shippingAddressRouter);
// app.use("/api/billingAddress", billingAddressRouter);
app.use("/api/cart", cartRouter);
app.use("/api", paymentRouter); // includes /makePayment
app.use("/api/invoice", invoiceRoutes); // includes /makePayment
app.use("/api/co2", Co2Routes); // includes /makePayment
app.use('/api/reviews', ReviewRoutes);
app.use('/api', GeocodeRoutes);
app.use("/api", TranslationRoutes);
app.use('/api/shipment', shipmentRoutes);
app.use('/api/warehouse', wareHouseRoutes);
app.use("/api/firebasenotifications", firebaseNotificationRoutes);
app.use('/api', require('./routes/shipmentWebhook'));
app.use('/api/admin-notify', adminNotificationRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong!" });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
