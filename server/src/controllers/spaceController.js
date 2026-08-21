const Space = require("../models/Space");
const Booking = require("../models/Booking");
const MaintenanceWindow = require("../models/MaintenanceWindow");
const { listSpacesQuery, createSpaceBody, updateSpaceBody, availabilityQuery } = require("../validators/space");
const { sendSuccess } = require("../utils/response");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parseOrThrow } = require("../utils/parse");
const { getPaginationParams, buildPaginationMeta } = require("../utils/pagination");
const { rejectPendingBookingsForSpace } = require("../services/bookingService");

const listSpaces = asyncHandler(async (req, res) => {
  const { page, limit, search, type, capacity, includeAll } = parseOrThrow(listSpacesQuery, req.query);
  const canIncludeAll = includeAll && req.user?.role === "admin";
  const filter = canIncludeAll ? {} : { isActive: true };

  if (search) {
    filter.name = { $regex: search, $options: "i" };
  }
  if (type) {
    filter.type = type;
  }
  if (capacity) {
    filter.capacity = { $gte: capacity };
  }

  const { skip, page: p, limit: l } = getPaginationParams(page, limit);
  const [spaces, total] = await Promise.all([
    Space.find(filter).sort({ createdAt: -1 }).skip(skip).limit(l).lean(),
    Space.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: "Spaces retrieved successfully",
    data: {
      spaces,
      pagination: buildPaginationMeta(p, l, total),
    },
  });
});

const getSpaceById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const space = await Space.findById(id).lean();
  if (!space) {
    throw new AppError("Space not found", 404, "NOT_FOUND");
  }

  return sendSuccess(res, {
    message: "Space retrieved successfully",
    data: space,
  });
});

const createSpace = asyncHandler(async (req, res) => {
  const data = parseOrThrow(createSpaceBody, req.body);
  const space = await Space.create(data);

  return sendSuccess(res, {
    message: "Space created successfully",
    data: space,
    statusCode: 201,
  });
});

const updateSpace = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = parseOrThrow(updateSpaceBody, req.body);

  const space = await Space.findByIdAndUpdate(id, data, { returnDocument: "after", runValidators: true });
  if (!space) {
    throw new AppError("Space not found", 404, "NOT_FOUND");
  }

  return sendSuccess(res, {
    message: "Space updated successfully",
    data: space,
  });
});

const deleteSpace = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const space = await Space.findById(id);
  if (!space) {
    throw new AppError("Space not found", 404, "NOT_FOUND");
  }

  space.isActive = false;
  await space.save();
  await rejectPendingBookingsForSpace(space._id);

  return sendSuccess(res, {
    message: "Space deactivated successfully",
    data: space,
  });
});

const getAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { date } = parseOrThrow(availabilityQuery, req.query);

  const space = await Space.findById(id).lean();
  if (!space) {
    throw new AppError("Space not found", 404, "NOT_FOUND");
  }

  if (!space.isActive) {
    throw new AppError("Space is not active", 400, "SPACE_INACTIVE");
  }

  const dayStart = new Date(`${date}T00:00:00.000Z`);
  const dayEnd = new Date(`${date}T23:59:59.999Z`);

  const [bookings, maintenanceWindows] = await Promise.all([
    Booking.find({
      space: id,
      status: { $in: ["pending", "approved"] },
      startAt: { $lt: dayEnd },
      endAt: { $gt: dayStart },
    })
      .select("startAt endAt status")
      .lean(),
    MaintenanceWindow.find({
      space: id,
      startAt: { $lt: dayEnd },
      endAt: { $gt: dayStart },
    })
      .select("startAt endAt reason")
      .lean(),
  ]);

  return sendSuccess(res, {
    message: "Availability retrieved successfully",
    data: {
      space: { id: space._id, name: space.name, type: space.type, capacity: space.capacity },
      date,
      bookings: bookings.map((b) => ({
        startAt: b.startAt,
        endAt: b.endAt,
        status: b.status,
      })),
      maintenanceWindows: maintenanceWindows.map((m) => ({
        startAt: m.startAt,
        endAt: m.endAt,
        reason: m.reason,
      })),
    },
  });
});

module.exports = { listSpaces, getSpaceById, createSpace, updateSpace, deleteSpace, getAvailability };
