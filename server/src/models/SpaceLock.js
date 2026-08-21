const mongoose = require("mongoose");

const spaceLockSchema = new mongoose.Schema(
  {
    space: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Space",
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

spaceLockSchema.index({ space: 1 }, { unique: true });

module.exports = mongoose.model("SpaceLock", spaceLockSchema);
