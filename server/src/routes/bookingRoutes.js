const express = require("express");
const { createBooking, getMyBookings, getBookingById, cancelBooking } = require("../controllers/bookingController");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

router.post("/", authorize("member"), createBooking);
router.get("/my", getMyBookings);
router.get("/:id", getBookingById);
router.patch("/:id/cancel", cancelBooking);

module.exports = router;
