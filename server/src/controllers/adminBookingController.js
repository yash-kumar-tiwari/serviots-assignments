const Booking = require("../models/Booking");
const Space = require("../models/Space");
const { adminBookingsQuery } = require("../validators/booking");
const { sendSuccess } = require("../utils/response");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parseOrThrow } = require("../utils/parse");
const { getPaginationParams, buildPaginationMeta } = require("../utils/pagination");
const { acquireSpaceLock, releaseSpaceLock } = require("../services/spaceLock");
const {
  checkMaintenanceConflict,
  checkBookingConflict,
  autoRejectOverlappingPending,
} = require("../services/bookingService");

const listAdminBookings = asyncHandler(async (req, res) => {
  const { page, limit, status, space, from, to, sort } = parseOrThrow(adminBookingsQuery, req.query);
  const filter = {};

  if (status) filter.status = status;
  if (space) filter.space = space;
  if (from || to) {
    filter.startAt = {};
    if (from) filter.startAt.$gte = from;
    if (to) filter.startAt.$lte = to;
  }

  const sortDir = sort.startsWith("-") ? -1 : 1;
  const sortField = sort.startsWith("-") ? sort.slice(1) : sort;
  const { skip, page: p, limit: l } = getPaginationParams(page, limit);

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ [sortField]: sortDir })
      .skip(skip)
      .limit(l)
      .populate("user", "name email")
      .populate("space", "name type capacity")
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: "Bookings retrieved successfully",
    data: {
      bookings,
      pagination: buildPaginationMeta(p, l, total),
    },
  });
});

const approveBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError("Booking not found", 404, "BOOKING_NOT_FOUND");
  }

  if (booking.status !== "pending") {
    throw new AppError("Only pending bookings can be approved", 400, "BOOKING_NOT_PENDING");
  }

  const space = await Space.findById(booking.space).lean();
  if (!space) {
    throw new AppError("Space no longer exists", 400, "SPACE_UNAVAILABLE");
  }
  if (!space.isActive) {
    throw new AppError("Space is no longer active", 400, "SPACE_UNAVAILABLE");
  }

  await acquireSpaceLock(booking.space);

  try {
    const recheck = await Booking.findById(id);
    if (!recheck || recheck.status !== "pending") {
      throw new AppError("Booking is no longer pending", 400, "BOOKING_NOT_PENDING");
    }

    const maintenanceConflict = await checkMaintenanceConflict(booking.space, booking.startAt, booking.endAt);
    if (maintenanceConflict) {
      recheck.status = "rejected";
      await recheck.save();
      throw new AppError("Space is under maintenance during this time", 409, "MAINTENANCE_CONFLICT");
    }

    const bookingConflict = await checkBookingConflict(
      booking.space,
      booking.startAt,
      booking.endAt,
      booking._id,
      "approved"
    );
    if (bookingConflict) {
      recheck.status = "rejected";
      await recheck.save();
      throw new AppError("Conflicting approved booking exists", 409, "BOOKING_CONFLICT");
    }

    recheck.status = "approved";
    await recheck.save();

    await autoRejectOverlappingPending(booking.space, booking.startAt, booking.endAt);

    return sendSuccess(res, {
      message: "Booking approved successfully",
      data: recheck,
    });
  } finally {
    await releaseSpaceLock(booking.space);
  }
});

const rejectBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError("Booking not found", 404, "BOOKING_NOT_FOUND");
  }

  if (booking.status !== "pending") {
    throw new AppError("Only pending bookings can be rejected", 400, "BOOKING_NOT_PENDING");
  }

  await acquireSpaceLock(booking.space);

  try {
    const recheck = await Booking.findById(id);
    if (!recheck || recheck.status !== "pending") {
      throw new AppError("Booking is no longer pending", 400, "BOOKING_NOT_PENDING");
    }

    recheck.status = "rejected";
    await recheck.save();

    return sendSuccess(res, {
      message: "Booking rejected successfully",
      data: recheck,
    });
  } finally {
    await releaseSpaceLock(booking.space);
  }
});

module.exports = { listAdminBookings, approveBooking, rejectBooking };
