const MaintenanceWindow = require("../models/MaintenanceWindow");
const Space = require("../models/Space");
const { createMaintenanceBody, updateMaintenanceBody, listMaintenanceQuery } = require("../validators/maintenance");
const { sendSuccess } = require("../utils/response");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parseOrThrow } = require("../utils/parse");
const { getPaginationParams, buildPaginationMeta } = require("../utils/pagination");
const { findOverlappingInterval } = require("../utils/overlap");
const { acquireSpaceLock, releaseSpaceLock } = require("../services/spaceLock");
const { checkBookingConflict } = require("../services/bookingService");

const listMaintenance = asyncHandler(async (req, res) => {
  const { space, page, limit } = parseOrThrow(listMaintenanceQuery, req.query);
  const filter = {};
  if (space) {
    filter.space = space;
  }

  const { skip, page: p, limit: l } = getPaginationParams(page, limit);
  const [windows, total] = await Promise.all([
    MaintenanceWindow.find(filter)
      .populate("space", "name type")
      .sort({ startAt: -1 })
      .skip(skip)
      .limit(l)
      .lean(),
    MaintenanceWindow.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: "Maintenance windows retrieved successfully",
    data: {
      maintenanceWindows: windows,
      pagination: buildPaginationMeta(p, l, total),
    },
  });
});

const createMaintenance = asyncHandler(async (req, res) => {
  const { space, startAt, endAt, reason } = parseOrThrow(createMaintenanceBody, req.body);

  const spaceDoc = await Space.findById(space);
  if (!spaceDoc) {
    throw new AppError("Space not found", 404, "NOT_FOUND");
  }
  if (!spaceDoc.isActive) {
    throw new AppError("Cannot create maintenance for an inactive space", 400, "SPACE_INACTIVE");
  }

  const startDate = new Date(startAt);
  const endDate = new Date(endAt);
  if (startDate >= endDate) {
    throw new AppError("startAt must be before endAt", 400, "INVALID_DATE_RANGE");
  }

  await acquireSpaceLock(space);

  try {
    const existingWindows = await MaintenanceWindow.find({
      space,
      startAt: { $lt: endDate },
      endAt: { $gt: startDate },
    }).lean();

    const overlap = findOverlappingInterval(
      { startAt: startDate, endAt: endDate },
      existingWindows.map((w) => ({ startAt: w.startAt, endAt: w.endAt }))
    );
    if (overlap) {
      throw new AppError(
        "Maintenance window overlaps with an existing window for this space",
        409,
        "OVERLAPPING_MAINTENANCE"
      );
    }

    const bookingConflict = await checkBookingConflict(space, startDate, endDate);
    if (bookingConflict) {
      throw new AppError(
        "Maintenance window overlaps with an existing booking for this space",
        409,
        "MAINTENANCE_BOOKING_CONFLICT"
      );
    }

    const maintenance = await MaintenanceWindow.create({
      space,
      startAt: startDate,
      endAt: endDate,
      reason,
      createdBy: req.user._id,
    });

    const populated = await maintenance.populate("space", "name type");

    return sendSuccess(res, {
      message: "Maintenance window created successfully",
      data: populated,
      statusCode: 201,
    });
  } finally {
    await releaseSpaceLock(space);
  }
});

const updateMaintenance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updateData = parseOrThrow(updateMaintenanceBody, req.body);

  const existing = await MaintenanceWindow.findById(id);
  if (!existing) {
    throw new AppError("Maintenance window not found", 404, "NOT_FOUND");
  }

  if (updateData.space) {
    const spaceDoc = await Space.findById(updateData.space);
    if (!spaceDoc) {
      throw new AppError("Space not found", 404, "NOT_FOUND");
    }
    if (!spaceDoc.isActive) {
      throw new AppError("Cannot assign maintenance to an inactive space", 400, "SPACE_INACTIVE");
    }
  }

  const finalSpace = updateData.space || existing.space;
  const finalStart = updateData.startAt ? new Date(updateData.startAt) : existing.startAt;
  const finalEnd = updateData.endAt ? new Date(updateData.endAt) : existing.endAt;

  if (finalStart >= finalEnd) {
    throw new AppError("startAt must be before endAt", 400, "INVALID_DATE_RANGE");
  }

  await acquireSpaceLock(finalSpace);

  try {
    const existingWindows = await MaintenanceWindow.find({
      space: finalSpace,
      _id: { $ne: id },
      startAt: { $lt: finalEnd },
      endAt: { $gt: finalStart },
    }).lean();

    const overlap = findOverlappingInterval(
      { startAt: finalStart, endAt: finalEnd },
      existingWindows.map((w) => ({ startAt: w.startAt, endAt: w.endAt }))
    );
    if (overlap) {
      throw new AppError(
        "Maintenance window overlaps with an existing window for this space",
        409,
        "OVERLAPPING_MAINTENANCE"
      );
    }

    const bookingConflict = await checkBookingConflict(finalSpace, finalStart, finalEnd);
    if (bookingConflict) {
      throw new AppError(
        "Maintenance window overlaps with an existing booking for this space",
        409,
        "MAINTENANCE_BOOKING_CONFLICT"
      );
    }

    const maintenance = await MaintenanceWindow.findByIdAndUpdate(
      id,
      { ...updateData, startAt: finalStart, endAt: finalEnd },
      { returnDocument: "after", runValidators: true }
    ).populate("space", "name type");

    return sendSuccess(res, {
      message: "Maintenance window updated successfully",
      data: maintenance,
    });
  } finally {
    await releaseSpaceLock(finalSpace);
  }
});

const deleteMaintenance = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const maintenance = await MaintenanceWindow.findByIdAndDelete(id);
  if (!maintenance) {
    throw new AppError("Maintenance window not found", 404, "NOT_FOUND");
  }

  return sendSuccess(res, {
    message: "Maintenance window deleted successfully",
    data: null,
  });
});

module.exports = { listMaintenance, createMaintenance, updateMaintenance, deleteMaintenance };
