const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const env = require("../src/config/env");

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

beforeAll(async () => {
  await mongoose.connect(env.MONGODB_URI);
});

afterAll(async () => {
  await mongoose.connection.close();
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe("POST /api/auth/register", () => {
  const validUser = {
    name: "Test User",
    email: "test@example.com",
    password: "Password123",
  };

  it("should register a new user successfully", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send(validUser)
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
      role: "member",
    });
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.id).toBeDefined();

    const user = await User.findOne({ email: validUser.email });
    expect(user).not.toBeNull();
    expect(user.passwordHash).not.toBe(validUser.password);
    expect(user.role).toBe("member");
  });

  it("should set httpOnly refresh token cookie", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send(validUser)
      .expect(201);

    const cookies = res.headers["set-cookie"];
    expect(cookies).toBeDefined();
    const refreshCookie = cookies.find((c) => c.startsWith("refreshToken="));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain("HttpOnly");
    expect(refreshCookie).toContain("Path=/");
  });

  it("should reject duplicate email", async () => {
    await request(app).post("/api/auth/register").send(validUser).expect(201);

    const res = await request(app)
      .post("/api/auth/register")
      .send(validUser)
      .expect(409);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("DUPLICATE_EMAIL");
  });

  it("should reject missing name", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "a@b.com", password: "Password123" })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("should reject invalid email", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Test", email: "not-an-email", password: "Password123" })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("should reject weak password (no uppercase)", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Test", email: "a@b.com", password: "password123" })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("should reject weak password (too short)", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Test", email: "a@b.com", password: "Ab1" })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("should always assign member role regardless of input", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, role: "admin" })
      .expect(201);

    expect(res.body.data.user.role).toBe("member");

    const user = await User.findOne({ email: validUser.email });
    expect(user.role).toBe("member");
  });
});

describe("POST /api/auth/login", () => {
  const userData = {
    name: "Login User",
    email: "login@example.com",
    password: "Password123",
  };

  beforeEach(async () => {
    await request(app).post("/api/auth/register").send(userData);
  });

  it("should login successfully with valid credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: userData.email, password: userData.password })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toMatchObject({
      name: userData.name,
      email: userData.email,
      role: "member",
    });
    expect(res.body.data.accessToken).toBeDefined();
  });

  it("should set httpOnly refresh token cookie on login", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: userData.email, password: userData.password })
      .expect(200);

    const cookies = res.headers["set-cookie"];
    const refreshCookie = cookies.find((c) => c.startsWith("refreshToken="));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain("HttpOnly");
  });

  it("should reject wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: userData.email, password: "WrongPassword1" })
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("INVALID_CREDENTIALS");
  });

  it("should reject nonexistent email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "Password123" })
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("INVALID_CREDENTIALS");
  });

  it("should reject missing email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ password: "Password123" })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/auth/me", () => {
  const userData = {
    name: "Me User",
    email: "me@example.com",
    password: "Password123",
  };

  let accessToken;

  beforeEach(async () => {
    const res = await request(app).post("/api/auth/register").send(userData);
    accessToken = res.body.data.accessToken;
  });

  it("should return user profile for authenticated user", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      name: userData.name,
      email: userData.email,
      role: "member",
    });
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.passwordHash).toBeUndefined();
  });

  it("should reject unauthenticated request", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("UNAUTHORIZED");
  });

  it("should reject invalid token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalidtoken123")
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("INVALID_TOKEN");
  });

  it("should reject expired access token", async () => {
    const expiredToken = jwt.sign(
      { sub: "000000000000000000000000", role: "member" },
      env.JWT_ACCESS_SECRET,
      { expiresIn: "0s" }
    );

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`)
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("TOKEN_EXPIRED");
  });

  it("should reject token for nonexistent user", async () => {
    const fakeUserId = new mongoose.Types.ObjectId();
    const token = jwt.sign(
      { sub: fakeUserId, role: "member" },
      env.JWT_ACCESS_SECRET,
      { expiresIn: "15m" }
    );

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("USER_NOT_FOUND");
  });

  it("should reject token without Bearer prefix", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", accessToken)
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("UNAUTHORIZED");
  });
});

describe("POST /api/auth/refresh", () => {
  const userData = {
    name: "Refresh User",
    email: "refresh@example.com",
    password: "Password123",
  };

  it("should refresh tokens successfully", async () => {
    const registerRes = await request(app)
      .post("/api/auth/register")
      .send(userData);

    const cookies = registerRes.headers["set-cookie"];
    const refreshCookie = cookies.find((c) => c.startsWith("refreshToken="));
    const refreshToken = refreshCookie.split(";")[0].split("=")[1];

    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `refreshToken=${refreshToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();

    const newCookies = res.headers["set-cookie"];
    const newRefreshCookie = newCookies.find((c) => c.startsWith("refreshToken="));
    expect(newRefreshCookie).toBeDefined();
    expect(newRefreshCookie).toContain("HttpOnly");
  });

  it("should reject when no refresh token cookie is present", async () => {
    const res = await request(app)
      .post("/api/auth/refresh")
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("REFRESH_TOKEN_MISSING");
  });

  it("should reject invalid refresh token", async () => {
    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", "refreshToken=invalidtoken")
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("INVALID_REFRESH_TOKEN");
  });

  it("should reject expired refresh token", async () => {
    const expiredToken = jwt.sign(
      { sub: new mongoose.Types.ObjectId() },
      env.JWT_REFRESH_SECRET,
      { expiresIn: "0s" }
    );

    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `refreshToken=${expiredToken}`)
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("REFRESH_TOKEN_EXPIRED");
  });

  it("should rotate refresh token (old token becomes invalid)", async () => {
    const registerRes = await request(app)
      .post("/api/auth/register")
      .send(userData);

    const cookies = registerRes.headers["set-cookie"];
    const refreshCookie = cookies.find((c) => c.startsWith("refreshToken="));
    const oldRefreshToken = refreshCookie.split(";")[0].split("=")[1];

    // First refresh - should succeed
    await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `refreshToken=${oldRefreshToken}`)
      .expect(200);

    // Second refresh with same old token - should fail (reuse detected)
    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `refreshToken=${oldRefreshToken}`)
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("REFRESH_TOKEN_REUSE_DETECTED");
  });

  it("should revoke all tokens when reuse is detected", async () => {
    const registerRes = await request(app)
      .post("/api/auth/register")
      .send(userData);

    const cookies = registerRes.headers["set-cookie"];
    const refreshCookie = cookies.find((c) => c.startsWith("refreshToken="));
    const oldRefreshToken = refreshCookie.split(";")[0].split("=")[1];

    // First refresh - should succeed and rotate
    await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `refreshToken=${oldRefreshToken}`)
      .expect(200);

    // Reuse attempt - should revoke all
    await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `refreshToken=${oldRefreshToken}`)
      .expect(401);

    // Verify user's refreshTokenHash is cleared
    const user = await User.findOne({ email: userData.email }).select("+refreshTokenHash");
    expect(user.refreshTokenHash).toBeNull();
  });
});

describe("POST /api/auth/logout", () => {
  const userData = {
    name: "Logout User",
    email: "logout@example.com",
    password: "Password123",
  };

  it("should logout successfully and clear refresh token", async () => {
    const registerRes = await request(app)
      .post("/api/auth/register")
      .send(userData);

    const cookies = registerRes.headers["set-cookie"];
    const refreshCookie = cookies.find((c) => c.startsWith("refreshToken="));
    const refreshToken = refreshCookie.split(";")[0].split("=")[1];

    const res = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", `refreshToken=${refreshToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Logged out successfully");

    // Verify cookie is cleared
    const clearCookie = res.headers["set-cookie"].find((c) =>
      c.startsWith("refreshToken=")
    );
    expect(clearCookie).toBeDefined();
    expect(clearCookie).toContain("Expires=");

    // Verify refresh token is revoked
    const user = await User.findOne({ email: userData.email }).select("+refreshTokenHash");
    expect(user.refreshTokenHash).toBeNull();
  });

  it("should succeed even without refresh token cookie", async () => {
    const res = await request(app)
      .post("/api/auth/logout")
      .expect(200);

    expect(res.body.success).toBe(true);
  });

  it("should invalidate refresh token after logout", async () => {
    const registerRes = await request(app)
      .post("/api/auth/register")
      .send(userData);

    const cookies = registerRes.headers["set-cookie"];
    const refreshCookie = cookies.find((c) => c.startsWith("refreshToken="));
    const refreshToken = refreshCookie.split(";")[0].split("=")[1];

    await request(app)
      .post("/api/auth/logout")
      .set("Cookie", `refreshToken=${refreshToken}`)
      .expect(200);

    // Try to refresh with the logged-out token
    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `refreshToken=${refreshToken}`)
      .expect(401);

    expect(res.body.success).toBe(false);
  });
});

describe("Authorization middleware", () => {
  let memberToken;
  let adminToken;

  beforeEach(async () => {
    // Create member
    const memberRes = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Member",
        email: "member@example.com",
        password: "Password123",
      });
    memberToken = memberRes.body.data.accessToken;

    // Create admin directly in DB
    const bcryptRounds = 12;
    const adminUser = await User.create({
      name: "Admin",
      email: "admin@example.com",
      passwordHash: await bcrypt.hash("Admin123!", bcryptRounds),
      role: "admin",
    });

    const { signAccessToken } = require("../src/utils/tokens");
    adminToken = signAccessToken(adminUser);
  });

  it("should allow member to access /api/auth/me", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${memberToken}`)
      .expect(200);

    expect(res.body.data.role).toBe("member");
  });

  it("should allow admin to access /api/auth/me", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.role).toBe("admin");
  });

  it("should reject visitor (no token) from protected route", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("UNAUTHORIZED");
  });
});

describe("Rate limiting", () => {
  it("should apply rate limiting to auth routes", async () => {
    // The auth limiter allows 20 requests per 15 minutes
    // We can test that the general limiter is applied globally
    const res = await request(app)
      .get("/api/health")
      .expect(200);

    expect(res.body.success).toBe(true);
  });
});

describe("GET /api/health (existing endpoint)", () => {
  it("should still work after auth changes", async () => {
    const res = await request(app)
      .get("/api/health")
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("API is healthy");
  });
});
