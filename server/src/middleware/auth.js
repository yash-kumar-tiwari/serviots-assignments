const User = require("../models/User");
const { verifyAccessToken } = require("../utils/tokens");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required. Please provide a valid token.", 401, "UNAUTHORIZED");
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new AppError("Access token has expired. Please refresh.", 401, "TOKEN_EXPIRED");
    }
    throw new AppError("Invalid access token.", 401, "INVALID_TOKEN");
  }

  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new AppError("User no longer exists.", 401, "USER_NOT_FOUND");
  }

  req.user = user;
  next();
});

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
    }

    if (!roles.includes(req.user.role)) {
      throw new AppError(
        "You do not have permission to perform this action.",
        403,
        "FORBIDDEN"
      );
    }

    next();
  };
};

/** Attach req.user when a valid Bearer token is present; otherwise continue anonymously. */
const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired tokens for optional auth
  }
  next();
});

module.exports = { authenticate, authorize, optionalAuthenticate };
