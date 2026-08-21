const app = require("./app");
const env = require("./config/env");
const { connectDB, gracefulShutdown } = require("./config/db");

const start = async () => {
  await connectDB(env.MONGODB_URI);

  const server = app.listen(env.PORT, "0.0.0.0", () => {
    console.log(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
  });

  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

  process.on("unhandledRejection", (err) => {
    console.error("UNHANDLED REJECTION:", err.message);
    server.close(() => process.exit(1));
  });
};

start();
