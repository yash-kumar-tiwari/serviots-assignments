const SpaceLock = require("../models/SpaceLock");
const AppError = require("../utils/AppError");

const LOCK_TIMEOUT_MS = 30000;

async function acquireSpaceLock(spaceId) {
  const now = new Date();

  await SpaceLock.deleteMany({
    space: spaceId,
    createdAt: { $lt: new Date(now.getTime() - LOCK_TIMEOUT_MS) },
  }).catch(() => {});

  try {
    await SpaceLock.create({ space: spaceId, createdAt: now });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        "This space is being processed by another request. Please try again.",
        409,
        "BOOKING_CONFLICT"
      );
    }
    throw err;
  }
}

async function releaseSpaceLock(spaceId) {
  await SpaceLock.deleteOne({ space: spaceId }).catch(() => {});
}

module.exports = { acquireSpaceLock, releaseSpaceLock, LOCK_TIMEOUT_MS };
