// Routes (routes/itemRoutes.js)
const express = require("express");
const router = express.Router();
const itemController = require("../controllers/RequirementController");
const { auth } = require("../middlewares/auth");

router.post("/add", auth, itemController.createItem);
router.get("/get", itemController.getAllItems);
router.get("/get/:id", itemController.getItemById);
router.put("/edit/:id", itemController.updateItem);
router.delete("/delete/:id", itemController.deleteItem);

module.exports = router;
