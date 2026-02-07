  const express = require("express");
const {
  uploadFile,
  uploadMultipleFiles,
} = require("../controllers/uploadController");
const { auth } = require("../middlewares/auth");
const { adminauth } = require("../middlewares/adminAuth");
const router = express.Router();

router.post("/single", auth,uploadFile);
router.post("/multiple", auth, uploadMultipleFiles);
router.post("/admin/single", adminauth, uploadFile);
router.post("/admin/multiple", adminauth, uploadMultipleFiles);

module.exports = router;
