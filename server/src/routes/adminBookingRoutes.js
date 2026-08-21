const express = require("express");
const { listAdminBookings, approveBooking, rejectBooking } = require("../controllers/adminBookingController");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate, authorize("admin"));

router.get("/", listAdminBookings);
router.patch("/:id/approve", approveBooking);
router.patch("/:id/reject", rejectBooking);

module.exports = router;
