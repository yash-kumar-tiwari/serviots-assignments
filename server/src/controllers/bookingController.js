const Space = require("../models/Space");
const Booking = require("../models/Booking");
const { createBookingBody, myBookingsQuery } = require("../validators/booking");
const { sendSuccess } = require("../utils/response");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parseOrThrow } = require("../utils/parse");
const { getPaginationParams, buildPaginationMeta } = require("../utils/pagination");
const { acquireSpaceLock, releaseSpaceLock } = require("../services/spaceLock");
const { checkMaintenanceConflict, checkBookingConflict } = require("../services/bookingService");

const createBooking = asyncHandler(async (req, res) => {
  const { space: spaceId, startAt, endAt } = parseOrThrow(createBookingBody, req.body);
  const userId = req.user._id;

  const space = await Space.findById(spaceId).lean();
  if (!space) {
    throw new AppError("Space not found", 404, "SPACE_NOT_FOUND");
  }
  if (!space.isActive) {
    throw new AppError("Space is not active", 400, "SPACE_UNAVAILABLE");
  }

  await acquireSpaceLock(spaceId);

  try {
    const maintenanceConflict = await checkMaintenanceConflict(spaceId, startAt, endAt);
    if (maintenanceConflict) {
      throw new AppError("Space is under maintenance during this time", 409, "MAINTENANCE_CONFLICT");
    }

    const bookingConflict = await checkBookingConflict(spaceId, startAt, endAt);
    if (bookingConflict) {
      throw new AppError("Time slot is already booked", 409, "BOOKING_CONFLICT");
    }

    const booking = await Booking.create({
      user: userId,
      space: spaceId,
      startAt,
      endAt,
      status: "pending",
    });

    return sendSuccess(res, {
      message: "Booking created successfully",
      data: booking,
      statusCode: 201,
    });
  } finally {
    await releaseSpaceLock(spaceId);
  }
});

const getMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, status, from, to, sort } = parseOrThrow(myBookingsQuery, req.query);
  const filter = { user: req.user._id };

  if (status) filter.status = status;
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

const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const booking = await Booking.findById(id)
    .populate("user", "name email")
    .populate("space", "name type capacity")
    .lean();

  if (!booking) {
    throw new AppError("Booking not found", 404, "BOOKING_NOT_FOUND");
  }

  if (booking.user._id.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    throw new AppError("You can only access your own bookings", 403, "FORBIDDEN");
  }

  return sendSuccess(res, {
    message: "Booking retrieved successfully",
    data: booking,
  });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError("Booking not found", 404, "BOOKING_NOT_FOUND");
  }

  if (booking.user.toString() !== req.user._id.toString()) {
    throw new AppError("You can only cancel your own bookings", 403, "FORBIDDEN");
  }

  if (booking.status === "cancelled") {
    throw new AppError("Booking is already cancelled", 400, "BOOKING_ALREADY_CANCELLED");
  }

  if (booking.status === "rejected") {
    throw new AppError("Cannot cancel a rejected booking", 400, "BOOKING_NOT_PENDING");
  }

  if (booking.startAt.getTime() <= Date.now()) {
    throw new AppError("Cannot cancel a past or ongoing booking", 400, "PAST_BOOKING");
  }

  await acquireSpaceLock(booking.space);

  try {
    const fresh = await Booking.findById(id);
    if (fresh.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 400, "BOOKING_ALREADY_CANCELLED");
    }
    if (fresh.startAt.getTime() <= Date.now()) {
      throw new AppError("Cannot cancel a past or ongoing booking", 400, "PAST_BOOKING");
    }

    fresh.status = "cancelled";
    fresh.cancelledAt = new Date();
    await fresh.save();

    return sendSuccess(res, {
      message: "Booking cancelled successfully",
      data: fresh,
    });
  } finally {
    await releaseSpaceLock(booking.space);
  }
});

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
};
