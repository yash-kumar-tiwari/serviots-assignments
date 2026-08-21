const { z } = require("zod");
const dotenv = require("dotenv");

dotenv.config();

function parseClientOrigins(value) {
  const parts = String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const origins = [];
  for (const part of parts) {
    let parsed;
    try {
      parsed = new URL(part);
    } catch {
      throw new Error(`CLIENT_URL entry is not a valid URL: ${part}`);
    }
    // Normalize to origin (scheme + host + port) — strip path/query
    origins.push(parsed.origin);
  }
  return [...new Set(origins)];
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().default(5000),
    MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
    CLIENT_URL: z.string().optional(),
    JWT_ACCESS_SECRET: z.string().min(1, "JWT_ACCESS_SECRET is required"),
    JWT_REFRESH_SECRET: z.string().min(1, "JWT_REFRESH_SECRET is required"),
    ACCESS_TOKEN_EXPIRES_IN: z.string().default("15m"),
    REFRESH_TOKEN_EXPIRES_IN: z.string().default("7d"),
  })
  .superRefine((data, ctx) => {
    const raw =
      data.CLIENT_URL && data.CLIENT_URL.trim()
        ? data.CLIENT_URL
        : data.NODE_ENV === "production"
          ? ""
          : "http://localhost:3000";

    if (data.NODE_ENV === "production" && !raw) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["CLIENT_URL"],
        message: "CLIENT_URL must include at least one valid origin in production",
      });
      return;
    }

    try {
      parseClientOrigins(raw);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["CLIENT_URL"],
        message: err.message,
      });
    }
  });

let env;

try {
  const parsed = envSchema.parse(process.env);
  const rawClientUrl =
    parsed.CLIENT_URL && parsed.CLIENT_URL.trim()
      ? parsed.CLIENT_URL
      : "http://localhost:3000";
  const CLIENT_ORIGINS = parseClientOrigins(rawClientUrl);
  env = {
    ...parsed,
    CLIENT_ORIGINS,
    CLIENT_URL: CLIENT_ORIGINS[0] || "http://localhost:3000",
  };
} catch (err) {
  console.error("❌ Environment validation failed:");
  if (err instanceof z.ZodError) {
    err.errors.forEach((e) => {
      console.error(`  - ${e.path.join(".")}: ${e.message}`);
    });
  } else {
    console.error(err);
  }
  process.exit(1);
}

module.exports = env;
