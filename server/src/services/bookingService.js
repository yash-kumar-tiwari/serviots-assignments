const Booking = require("../models/Booking");
const MaintenanceWindow = require("../models/MaintenanceWindow");

async function checkMaintenanceConflict(spaceId, startAt, endAt) {
  return MaintenanceWindow.findOne({
    space: spaceId,
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  }).lean();
}

async function checkBookingConflict(spaceId, startAt, endAt, excludeBookingId, statusFilter) {
  const query = {
    space: spaceId,
    status: statusFilter || { $in: ["pending", "approved"] },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }
  return Booking.findOne(query).lean();
}

async function autoRejectOverlappingPending(spaceId, approvedStartAt, approvedEndAt) {
  const overlapping = await Booking.find({
    space: spaceId,
    status: "pending",
    startAt: { $lt: approvedEndAt },
    endAt: { $gt: approvedStartAt },
  });

  if (overlapping.length > 0) {
    await Booking.updateMany(
      { _id: { $in: overlapping.map((b) => b._id) } },
      { $set: { status: "rejected" } }
    );
  }

  return overlapping.length;
}

async function rejectPendingBookingsForSpace(spaceId) {
  const result = await Booking.updateMany(
    { space: spaceId, status: "pending" },
    { $set: { status: "rejected" } }
  );
  return result.modifiedCount || 0;
}

module.exports = {
  checkMaintenanceConflict,
  checkBookingConflict,
  autoRejectOverlappingPending,
  rejectPendingBookingsForSpace,
};
