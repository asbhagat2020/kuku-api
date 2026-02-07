const express = require("express");
const { addPermission } = require("../controllers/permissionController");

const router = express.Router();

router.post("/add", addPermission);

module.exports = router;
