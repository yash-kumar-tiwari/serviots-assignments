const rateLimit = require("express-rate-limit");

const createLimiter = (options = {}) => {
  if (process.env.NODE_ENV === "test") {
    return (req, res, next) => next();
  }
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000,
    max: options.max || 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests, please try again later.",
      code: "RATE_LIMIT_EXCEEDED",
      errors: [],
    },
  });
};

const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
});

const generalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
});

module.exports = { createLimiter, authLimiter, generalLimiter };
