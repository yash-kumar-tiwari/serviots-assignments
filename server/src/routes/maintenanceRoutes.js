const express = require("express");
const { listMaintenance, createMaintenance, updateMaintenance, deleteMaintenance } = require("../controllers/maintenanceController");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate, authorize("admin"));

router.get("/", listMaintenance);
router.post("/", createMaintenance);
router.patch("/:id", updateMaintenance);
router.delete("/:id", deleteMaintenance);

module.exports = router;
