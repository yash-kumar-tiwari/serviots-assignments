const bcrypt = require("bcrypt");
const crypto = require("crypto");
const User = require("../models/User");
const { registerSchema, loginSchema } = require("../validators/auth");
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require("../utils/tokens");
const { sendSuccess } = require("../utils/response");
const AppError = require("../utils/AppError");
const { parseOrThrow } = require("../utils/parse");

const BCRYPT_ROUNDS = 12;

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const register = async (req, res) => {
  const { name, email, password } = parseOrThrow(registerSchema, req.body);

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError("An account with this email already exists.", 409, "DUPLICATE_EMAIL");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: "member",
  });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await User.updateOne({ _id: user._id }, { refreshTokenHash: hashToken(refreshToken) });

  res.cookie("refreshToken", refreshToken, REFRESH_COOKIE_OPTIONS);

  return sendSuccess(res, {
    message: "Registration successful",
    data: {
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
    },
    statusCode: 201,
  });
};

const login = async (req, res) => {
  const { email, password } = parseOrThrow(loginSchema, req.body);
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await User.updateOne({ _id: user._id }, { refreshTokenHash: hashToken(refreshToken) });

  res.cookie("refreshToken", refreshToken, REFRESH_COOKIE_OPTIONS);

  return sendSuccess(res, {
    message: "Login successful",
    data: {
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
    },
  });
};

const refresh = async (req, res) => {
  const { refreshToken } = req.cookies;
  if (!refreshToken) {
    throw new AppError("Refresh token not found. Please log in again.", 401, "REFRESH_TOKEN_MISSING");
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new AppError("Refresh token has expired. Please log in again.", 401, "REFRESH_TOKEN_EXPIRED");
    }
    throw new AppError("Invalid refresh token.", 401, "INVALID_REFRESH_TOKEN");
  }

  const user = await User.findById(decoded.sub).select("+refreshTokenHash");
  if (!user) {
    throw new AppError("User no longer exists.", 401, "USER_NOT_FOUND");
  }

  const incomingHash = hashToken(refreshToken);
  if (!user.refreshTokenHash || user.refreshTokenHash !== incomingHash) {
    await User.updateOne({ _id: decoded.sub }, { refreshTokenHash: null });
    throw new AppError(
      "Refresh token has been revoked. Please log in again.",
      401,
      "REFRESH_TOKEN_REUSE_DETECTED"
    );
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);

  await User.updateOne({ _id: decoded.sub }, { refreshTokenHash: hashToken(newRefreshToken) });

  res.cookie("refreshToken", newRefreshToken, REFRESH_COOKIE_OPTIONS);

  return sendSuccess(res, {
    message: "Token refreshed successfully",
    data: { accessToken: newAccessToken },
  });
};

const logout = async (req, res) => {
  const { refreshToken } = req.cookies;
  if (refreshToken) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      await User.updateOne({ _id: decoded.sub }, { refreshTokenHash: null });
    } catch {
      // Token might be invalid/expired - still clear cookie
    }
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  return sendSuccess(res, { message: "Logged out successfully", data: null });
};

const getMe = async (req, res) => {
  return sendSuccess(res, {
    message: "User profile retrieved",
    data: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
};

module.exports = { register, login, refresh, logout, getMe };
