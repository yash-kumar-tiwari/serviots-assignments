const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const Space = require("../src/models/Space");
const Booking = require("../src/models/Booking");
const MaintenanceWindow = require("../src/models/MaintenanceWindow");
const env = require("../src/config/env");
const { signAccessToken } = require("../src/utils/tokens");

let adminToken;
let memberToken;
let adminId;
let memberId;

beforeAll(async () => {
  await mongoose.connect(env.MONGODB_URI);
});

afterAll(async () => {
  await mongoose.connection.close();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Space.deleteMany({});
  await Booking.deleteMany({});
  await MaintenanceWindow.deleteMany({});

  const bcryptRounds = 12;

  const admin = await User.create({
    name: "Admin",
    email: "admin@test.com",
    passwordHash: await bcrypt.hash("Admin123!", bcryptRounds),
    role: "admin",
  });
  adminId = admin._id;
  adminToken = signAccessToken(admin);

  const member = await User.create({
    name: "Member",
    email: "member@test.com",
    passwordHash: await bcrypt.hash("Member123!", bcryptRounds),
    role: "member",
  });
  memberId = member._id;
  memberToken = signAccessToken(member);
});

const createTestSpace = async (overrides = {}) => {
  const defaults = {
    name: "Test Desk",
    type: "desk",
    capacity: 1,
    amenities: ["WiFi"],
    description: "A test desk",
    isActive: true,
  };
  return Space.create({ ...defaults, ...overrides });
};

// ─────────────────────────────────────────────
// Public Space Listing
// ─────────────────────────────────────────────
describe("GET /api/spaces", () => {
  beforeEach(async () => {
    await createTestSpace({ name: "Hot Desk A", type: "desk", capacity: 1 });
    await createTestSpace({ name: "Hot Desk B", type: "desk", capacity: 2 });
    await createTestSpace({ name: "Meeting Room 1", type: "meeting_room", capacity: 6 });
    await createTestSpace({ name: "Meeting Room 2", type: "meeting_room", capacity: 12, isActive: false });
  });

  it("should return active spaces for visitors", async () => {
    const res = await request(app).get("/api/spaces").expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.spaces).toHaveLength(3);
    expect(res.body.data.pagination).toMatchObject({
      page: 1,
      limit: 12,
      total: 3,
      totalPages: 1,
    });
  });

  it("should not return inactive spaces", async () => {
    const res = await request(app).get("/api/spaces").expect(200);
    const names = res.body.data.spaces.map((s) => s.name);
    expect(names).not.toContain("Meeting Room 2");
  });

  it("should support pagination", async () => {
    const res = await request(app).get("/api/spaces?page=1&limit=2").expect(200);

    expect(res.body.data.spaces).toHaveLength(2);
    expect(res.body.data.pagination).toMatchObject({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
  });

  it("should search by name", async () => {
    const res = await request(app).get("/api/spaces?search=meeting").expect(200);

    // Only active spaces are returned; Meeting Room 2 is inactive
    expect(res.body.data.spaces).toHaveLength(1);
    expect(res.body.data.spaces[0].name).toBe("Meeting Room 1");
  });

  it("should filter by type", async () => {
    const res = await request(app).get("/api/spaces?type=desk").expect(200);

    expect(res.body.data.spaces).toHaveLength(2);
    res.body.data.spaces.forEach((s) => {
      expect(s.type).toBe("desk");
    });
  });

  it("should filter by capacity (return spaces with capacity >= value)", async () => {
    const res = await request(app).get("/api/spaces?capacity=6").expect(200);

    expect(res.body.data.spaces).toHaveLength(1);
    expect(res.body.data.spaces[0].name).toBe("Meeting Room 1");
  });

  it("should combine search and filters", async () => {
    // Create an active meeting room with high capacity for this test
    await createTestSpace({ name: "Board Room", type: "meeting_room", capacity: 20 });

    const res = await request(app)
      .get("/api/spaces?search=room&capacity=10")
      .expect(200);

    expect(res.body.data.spaces).toHaveLength(1);
    expect(res.body.data.spaces[0].name).toBe("Board Room");
  });

  it("should reject invalid pagination", async () => {
    const res = await request(app).get("/api/spaces?page=0").expect(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("should reject invalid type filter", async () => {
    const res = await request(app).get("/api/spaces?type=invalid").expect(400);
    expect(res.body.success).toBe(false);
  });
});

// ─────────────────────────────────────────────
// Space Details
// ─────────────────────────────────────────────
describe("GET /api/spaces/:id", () => {
  it("should return a space by ID for visitors", async () => {
    const space = await createTestSpace();
    const res = await request(app).get(`/api/spaces/${space._id}`).expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Test Desk");
    expect(res.body.data.type).toBe("desk");
    expect(res.body.data.capacity).toBe(1);
  });

  it("should return 404 for nonexistent space", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/spaces/${fakeId}`).expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("NOT_FOUND");
  });

  it("should return 400 for invalid ID", async () => {
    const res = await request(app).get("/api/spaces/invalid-id").expect(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("INVALID_ID");
  });
});

// ─────────────────────────────────────────────
// Admin Create Space
// ─────────────────────────────────────────────
describe("POST /api/spaces (admin)", () => {
  const validSpace = {
    name: "New Desk",
    type: "desk",
    capacity: 1,
    amenities: ["WiFi", "Monitor"],
    description: "A brand new desk",
  };

  it("should create a space as admin", async () => {
    const res = await request(app)
      .post("/api/spaces")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validSpace)
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("New Desk");
    expect(res.body.data.isActive).toBe(true);

    const dbSpace = await Space.findById(res.body.data._id);
    expect(dbSpace).not.toBeNull();
  });

  it("should reject member from creating space", async () => {
    const res = await request(app)
      .post("/api/spaces")
      .set("Authorization", `Bearer ${memberToken}`)
      .send(validSpace)
      .expect(403);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("FORBIDDEN");
  });

  it("should reject visitor from creating space", async () => {
    const res = await request(app)
      .post("/api/spaces")
      .send(validSpace)
      .expect(401);

    expect(res.body.success).toBe(false);
  });

  it("should reject missing required fields", async () => {
    const res = await request(app)
      .post("/api/spaces")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Only Name" })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("should reject invalid type", async () => {
    const res = await request(app)
      .post("/api/spaces")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validSpace, type: "invalid" })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it("should reject capacity < 1", async () => {
    const res = await request(app)
      .post("/api/spaces")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validSpace, capacity: 0 })
      .expect(400);

    expect(res.body.success).toBe(false);
  });
});

// ─────────────────────────────────────────────
// Admin Update Space
// ─────────────────────────────────────────────
describe("PATCH /api/spaces/:id (admin)", () => {
  it("should update a space as admin", async () => {
    const space = await createTestSpace();
    const res = await request(app)
      .patch(`/api/spaces/${space._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Desk", capacity: 5 })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Updated Desk");
    expect(res.body.data.capacity).toBe(5);
  });

  it("should reject member from updating space", async () => {
    const space = await createTestSpace();
    const res = await request(app)
      .patch(`/api/spaces/${space._id}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ name: "Hacked" })
      .expect(403);

    expect(res.body.success).toBe(false);
  });

  it("should return 404 for nonexistent space", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .patch(`/api/spaces/${fakeId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Nope" })
      .expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("NOT_FOUND");
  });

  it("should reject empty update body", async () => {
    const space = await createTestSpace();
    const res = await request(app)
      .patch(`/api/spaces/${space._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({})
      .expect(400);

    expect(res.body.success).toBe(false);
  });
});

// ─────────────────────────────────────────────
// Admin Delete Space (soft delete / deactivate)
// ─────────────────────────────────────────────
describe("DELETE /api/spaces/:id (admin)", () => {
  it("should deactivate a space as admin", async () => {
    const space = await createTestSpace();
    const res = await request(app)
      .delete(`/api/spaces/${space._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/deactivated/i);

    const dbSpace = await Space.findById(space._id);
    expect(dbSpace.isActive).toBe(false);
  });

  it("should reject member from deactivating space", async () => {
    const space = await createTestSpace();
    const res = await request(app)
      .delete(`/api/spaces/${space._id}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .expect(403);

    expect(res.body.success).toBe(false);
  });

  it("should return 404 for nonexistent space", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/api/spaces/${fakeId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(404);

    expect(res.body.success).toBe(false);
  });

  it("deactivated space should not appear in public listing", async () => {
    const space = await createTestSpace();
    await request(app)
      .delete(`/api/spaces/${space._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    const listRes = await request(app).get("/api/spaces").expect(200);
    expect(listRes.body.data.spaces).toHaveLength(0);
  });

  it("should reject pending bookings when space is deactivated", async () => {
    const space = await createTestSpace();
    const startAt = new Date(Date.now() + 24 * 3600000);
    const endAt = new Date(startAt.getTime() + 2 * 3600000);

    const booking = await Booking.create({
      user: memberId,
      space: space._id,
      startAt,
      endAt,
      status: "pending",
    });

    const approved = await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date(startAt.getTime() + 4 * 3600000),
      endAt: new Date(startAt.getTime() + 6 * 3600000),
      status: "approved",
    });

    await request(app)
      .delete(`/api/spaces/${space._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    const pendingAfter = await Booking.findById(booking._id);
    const approvedAfter = await Booking.findById(approved._id);
    expect(pendingAfter.status).toBe("rejected");
    expect(approvedAfter.status).toBe("approved");
  });
});

// ─────────────────────────────────────────────
// includeAll flag
// ─────────────────────────────────────────────
describe("GET /api/spaces?includeAll", () => {
  it("should ignore includeAll for anonymous visitors", async () => {
    await createTestSpace({ name: "Active Desk" });
    await createTestSpace({ name: "Inactive Desk", isActive: false });

    const res = await request(app).get("/api/spaces?includeAll=true").expect(200);
    expect(res.body.data.spaces).toHaveLength(1);
    expect(res.body.data.spaces[0].name).toBe("Active Desk");
  });

  it("should ignore includeAll for members", async () => {
    await createTestSpace({ name: "Active Desk" });
    await createTestSpace({ name: "Inactive Desk", isActive: false });

    const res = await request(app)
      .get("/api/spaces?includeAll=true")
      .set("Authorization", `Bearer ${memberToken}`)
      .expect(200);

    expect(res.body.data.spaces).toHaveLength(1);
  });

  it("should honor includeAll for admins", async () => {
    await createTestSpace({ name: "Active Desk" });
    await createTestSpace({ name: "Inactive Desk", isActive: false });

    const res = await request(app)
      .get("/api/spaces?includeAll=true")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.spaces).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────
// Availability API
// ─────────────────────────────────────────────
describe("GET /api/spaces/:id/availability", () => {
  let space;

  beforeEach(async () => {
    space = await createTestSpace();
  });

  it("should return availability for a given date", async () => {
    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability?date=2026-08-25`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.space.id).toBe(String(space._id));
    expect(res.body.data.date).toBe("2026-08-25");
    expect(res.body.data.bookings).toEqual([]);
    expect(res.body.data.maintenanceWindows).toEqual([]);
  });

  it("should include pending and approved bookings", async () => {
    await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date("2026-08-25T09:00:00.000Z"),
      endAt: new Date("2026-08-25T11:00:00.000Z"),
      status: "pending",
    });
    await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date("2026-08-25T14:00:00.000Z"),
      endAt: new Date("2026-08-25T16:00:00.000Z"),
      status: "approved",
    });

    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability?date=2026-08-25`)
      .expect(200);

    expect(res.body.data.bookings).toHaveLength(2);
    const statuses = res.body.data.bookings.map((b) => b.status);
    expect(statuses).toContain("pending");
    expect(statuses).toContain("approved");
  });

  it("should exclude rejected and cancelled bookings", async () => {
    await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date("2026-08-25T09:00:00.000Z"),
      endAt: new Date("2026-08-25T11:00:00.000Z"),
      status: "rejected",
    });
    await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date("2026-08-25T14:00:00.000Z"),
      endAt: new Date("2026-08-25T16:00:00.000Z"),
      status: "cancelled",
    });

    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability?date=2026-08-25`)
      .expect(200);

    expect(res.body.data.bookings).toHaveLength(0);
  });

  it("should include maintenance windows", async () => {
    await MaintenanceWindow.create({
      space: space._id,
      startAt: new Date("2026-08-25T08:00:00.000Z"),
      endAt: new Date("2026-08-25T10:00:00.000Z"),
      reason: "Cleaning",
      createdBy: adminId,
    });

    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability?date=2026-08-25`)
      .expect(200);

    expect(res.body.data.maintenanceWindows).toHaveLength(1);
    expect(res.body.data.maintenanceWindows[0].reason).toBe("Cleaning");
  });

  it("should return 400 for invalid date format", async () => {
    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability?date=not-a-date`)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("should return 400 when date is missing", async () => {
    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability`)
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it("should return 404 for nonexistent space", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .get(`/api/spaces/${fakeId}/availability?date=2026-08-25`)
      .expect(404);

    expect(res.body.success).toBe(false);
  });

  it("should return 400 for inactive space", async () => {
    space.isActive = false;
    await space.save();

    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability?date=2026-08-25`)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("SPACE_INACTIVE");
  });

  it("should not be affected by rejected bookings across spaces", async () => {
    const otherSpace = await createTestSpace({ name: "Other Desk" });
    await Booking.create({
      user: memberId,
      space: otherSpace._id,
      startAt: new Date("2026-08-25T09:00:00.000Z"),
      endAt: new Date("2026-08-25T11:00:00.000Z"),
      status: "approved",
    });

    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability?date=2026-08-25`)
      .expect(200);

    expect(res.body.data.bookings).toHaveLength(0);
  });
});
