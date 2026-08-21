const express = require("express");
const { listSpaces, getSpaceById, createSpace, updateSpace, deleteSpace, getAvailability } = require("../controllers/spaceController");
const { authenticate, authorize, optionalAuthenticate } = require("../middleware/auth");

const router = express.Router();

router.get("/", optionalAuthenticate, listSpaces);
router.get("/:id", getSpaceById);
router.get("/:id/availability", getAvailability);

router.post("/", authenticate, authorize("admin"), createSpace);
router.patch("/:id", authenticate, authorize("admin"), updateSpace);
router.delete("/:id", authenticate, authorize("admin"), deleteSpace);

module.exports = router;
