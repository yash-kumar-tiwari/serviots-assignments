const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const env = require("./config/env");
const healthRoutes = require("./routes/healthRoutes");
const authRoutes = require("./routes/authRoutes");
const spaceRoutes = require("./routes/spaceRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const maintenanceRoutes = require("./routes/maintenanceRoutes");
const adminBookingRoutes = require("./routes/adminBookingRoutes");
const errorHandler = require("./middleware/errorHandler");
const { generalLimiter, authLimiter } = require("./middleware/rateLimiter");
const AppError = require("./utils/AppError");

const app = express();

const DEV_LOCAL_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"];

const corsAllowlist = new Set([
  ...env.CLIENT_ORIGINS,
  ...(env.NODE_ENV === "development" || env.NODE_ENV === "test"
    ? DEV_LOCAL_ORIGINS
    : []),
]);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || corsAllowlist.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// Unauthenticated health probes (Render / load balancers) — before rate limiting
app.get("/health", (req, res) => {
  res.status(200).json({ success: true, message: "API is healthy" });
});

app.use(generalLimiter);

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/spaces", spaceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin/maintenance", maintenanceRoutes);
app.use("/api/admin/bookings", adminBookingRoutes);

app.use("/{*splat}", (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404, "NOT_FOUND"));
});

app.use(errorHandler);

module.exports = app;
