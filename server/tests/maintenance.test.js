const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const Space = require("../src/models/Space");
const MaintenanceWindow = require("../src/models/MaintenanceWindow");
const Booking = require("../src/models/Booking");
const SpaceLock = require("../src/models/SpaceLock");
const env = require("../src/config/env");
const { signAccessToken } = require("../src/utils/tokens");

let adminToken;
let memberToken;
let adminId;
let memberId;
let space;

beforeAll(async () => {
  await mongoose.connect(env.MONGODB_URI);
});

afterAll(async () => {
  await mongoose.connection.close();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Space.deleteMany({});
  await MaintenanceWindow.deleteMany({});
  await Booking.deleteMany({});
  await SpaceLock.deleteMany({});

  const bcryptRounds = 12;

  const admin = await User.create({
    name: "Admin",
    email: "admin@test.com",
    passwordHash: await bcrypt.hash("Admin123!", bcryptRounds),
    role: "admin",
  });
  adminToken = signAccessToken(admin);
  adminId = admin._id;

  const member = await User.create({
    name: "Member",
    email: "member@test.com",
    passwordHash: await bcrypt.hash("Member123!", bcryptRounds),
    role: "member",
  });
  memberToken = signAccessToken(member);
  memberId = member._id;

  space = await Space.create({
    name: "Test Room",
    type: "meeting_room",
    capacity: 6,
    amenities: ["Projector"],
    description: "A meeting room",
    isActive: true,
  });
});

const createMaintenance = (overrides = {}) => {
  const defaults = {
    space: space._id,
    startAt: "2026-09-01T09:00:00.000Z",
    endAt: "2026-09-01T12:00:00.000Z",
    reason: "Scheduled maintenance",
    createdBy: adminId,
  };
  return MaintenanceWindow.create({ ...defaults, ...overrides });
};

// ─────────────────────────────────────────────
// List Maintenance (admin)
// ─────────────────────────────────────────────
describe("GET /api/admin/maintenance", () => {
  it("should list maintenance windows for admin", async () => {
    await createMaintenance();
    await createMaintenance({
      startAt: "2026-09-02T09:00:00.000Z",
      endAt: "2026-09-02T12:00:00.000Z",
    });

    const res = await request(app)
      .get("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.maintenanceWindows).toHaveLength(2);
    expect(res.body.data.pagination.total).toBe(2);
  });

  it("should filter by space", async () => {
    const otherSpace = await Space.create({
      name: "Other Room",
      type: "desk",
      capacity: 1,
    });
    await createMaintenance();
    await createMaintenance({ space: otherSpace._id });

    const res = await request(app)
      .get(`/api/admin/maintenance?space=${space._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.maintenanceWindows).toHaveLength(1);
  });

  it("should reject member", async () => {
    const res = await request(app)
      .get("/api/admin/maintenance")
      .set("Authorization", `Bearer ${memberToken}`)
      .expect(403);

    expect(res.body.success).toBe(false);
  });

  it("should reject visitor", async () => {
    const res = await request(app)
      .get("/api/admin/maintenance")
      .expect(401);

    expect(res.body.success).toBe(false);
  });
});

// ─────────────────────────────────────────────
// Create Maintenance (admin)
// ─────────────────────────────────────────────
describe("POST /api/admin/maintenance", () => {
  const validWindow = {
    startAt: "2026-09-10T08:00:00.000Z",
    endAt: "2026-09-10T14:00:00.000Z",
    reason: "Deep cleaning",
  };

  it("should create a maintenance window as admin", async () => {
    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validWindow, space: space._id })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.reason).toBe("Deep cleaning");
    expect(res.body.data.space.name).toBe("Test Room");

    const dbWindow = await MaintenanceWindow.findById(res.body.data._id);
    expect(dbWindow).not.toBeNull();
    expect(dbWindow.createdBy).toBeDefined();
  });

  it("should reject overlapping maintenance window", async () => {
    await createMaintenance({
      startAt: "2026-09-10T10:00:00.000Z",
      endAt: "2026-09-10T16:00:00.000Z",
    });

    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validWindow, space: space._id })
      .expect(409);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("OVERLAPPING_MAINTENANCE");
  });

  it("should reject adjacent non-overlapping windows (half-open interval)", async () => {
    await createMaintenance({
      startAt: "2026-09-10T08:00:00.000Z",
      endAt: "2026-09-10T10:00:00.000Z",
    });

    // This starts exactly when the other ends - should NOT overlap
    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validWindow,
        space: space._id,
        startAt: "2026-09-10T10:00:00.000Z",
        endAt: "2026-09-10T14:00:00.000Z",
      })
      .expect(201);

    expect(res.body.success).toBe(true);
  });

  it("should reject startAt >= endAt", async () => {
    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validWindow,
        space: space._id,
        startAt: "2026-09-10T14:00:00.000Z",
        endAt: "2026-09-10T08:00:00.000Z",
      })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it("should reject invalid space ID", async () => {
    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validWindow, space: "invalid-id" })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it("should reject nonexistent space", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validWindow, space: fakeId })
      .expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("NOT_FOUND");
  });

  it("should reject inactive space", async () => {
    space.isActive = false;
    await space.save();

    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validWindow, space: space._id })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("SPACE_INACTIVE");
  });

  it("should reject maintenance overlapping an approved booking", async () => {
    await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date("2026-09-10T09:00:00.000Z"),
      endAt: new Date("2026-09-10T11:00:00.000Z"),
      status: "approved",
    });

    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validWindow, space: space._id })
      .expect(409);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("MAINTENANCE_BOOKING_CONFLICT");
  });

  it("should reject maintenance overlapping a pending booking", async () => {
    await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date("2026-09-10T09:00:00.000Z"),
      endAt: new Date("2026-09-10T11:00:00.000Z"),
      status: "pending",
    });

    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validWindow, space: space._id })
      .expect(409);

    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("MAINTENANCE_BOOKING_CONFLICT");
  });

  it("should allow maintenance adjacent to a booking (half-open)", async () => {
    await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date("2026-09-10T08:00:00.000Z"),
      endAt: new Date("2026-09-10T10:00:00.000Z"),
      status: "approved",
    });

    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        space: space._id,
        startAt: "2026-09-10T10:00:00.000Z",
        endAt: "2026-09-10T14:00:00.000Z",
        reason: "Adjacent to booking",
      })
      .expect(201);

    expect(res.body.success).toBe(true);
  });

  it("should reject member", async () => {
    const res = await request(app)
      .post("/api/admin/maintenance")
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ ...validWindow, space: space._id })
      .expect(403);

    expect(res.body.success).toBe(false);
  });

  it("should reject visitor", async () => {
    const res = await request(app)
      .post("/api/admin/maintenance")
      .send({ ...validWindow, space: space._id })
      .expect(401);

    expect(res.body.success).toBe(false);
  });
});

// ─────────────────────────────────────────────
// Update Maintenance (admin)
// ─────────────────────────────────────────────
describe("PATCH /api/admin/maintenance/:id", () => {
  it("should update a maintenance window", async () => {
    const window = await createMaintenance();

    const res = await request(app)
      .patch(`/api/admin/maintenance/${window._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reason: "Updated reason" })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.reason).toBe("Updated reason");
  });

  it("should update time range without overlap", async () => {
    const window = await createMaintenance({
      startAt: "2026-09-10T08:00:00.000Z",
      endAt: "2026-09-10T10:00:00.000Z",
    });

    const res = await request(app)
      .patch(`/api/admin/maintenance/${window._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        startAt: "2026-09-10T14:00:00.000Z",
        endAt: "2026-09-10T16:00:00.000Z",
      })
      .expect(200);

    expect(res.body.success).toBe(true);
  });

  it("should reject overlapping update", async () => {
    await createMaintenance({
      startAt: "2026-09-10T08:00:00.000Z",
      endAt: "2026-09-10T10:00:00.000Z",
    });
    const window2 = await createMaintenance({
      startAt: "2026-09-10T12:00:00.000Z",
      endAt: "2026-09-10T14:00:00.000Z",
    });

    const res = await request(app)
      .patch(`/api/admin/maintenance/${window2._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        startAt: "2026-09-10T09:00:00.000Z",
        endAt: "2026-09-10T11:00:00.000Z",
      })
      .expect(409);

    expect(res.body.code).toBe("OVERLAPPING_MAINTENANCE");
  });

  it("should reject update that overlaps an approved booking", async () => {
    const window = await createMaintenance({
      startAt: "2026-09-10T14:00:00.000Z",
      endAt: "2026-09-10T16:00:00.000Z",
    });

    await Booking.create({
      user: memberId,
      space: space._id,
      startAt: new Date("2026-09-10T09:00:00.000Z"),
      endAt: new Date("2026-09-10T11:00:00.000Z"),
      status: "approved",
    });

    const res = await request(app)
      .patch(`/api/admin/maintenance/${window._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        startAt: "2026-09-10T08:00:00.000Z",
        endAt: "2026-09-10T14:00:00.000Z",
      })
      .expect(409);

    expect(res.body.code).toBe("MAINTENANCE_BOOKING_CONFLICT");
  });

  it("should allow updating other fields of the same window", async () => {
    const window = await createMaintenance();

    const res = await request(app)
      .patch(`/api/admin/maintenance/${window._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reason: "Updated reason only" })
      .expect(200);

    expect(res.body.data.reason).toBe("Updated reason only");
  });

  it("should return 404 for nonexistent window", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .patch(`/api/admin/maintenance/${fakeId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reason: "Nope" })
      .expect(404);

    expect(res.body.success).toBe(false);
  });

  it("should reject member", async () => {
    const window = await createMaintenance();
    const res = await request(app)
      .patch(`/api/admin/maintenance/${window._id}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ reason: "Hacked" })
      .expect(403);

    expect(res.body.success).toBe(false);
  });
});

// ─────────────────────────────────────────────
// Delete Maintenance (admin)
// ─────────────────────────────────────────────
describe("DELETE /api/admin/maintenance/:id", () => {
  it("should delete a maintenance window", async () => {
    const window = await createMaintenance();

    const res = await request(app)
      .delete(`/api/admin/maintenance/${window._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);

    const dbWindow = await MaintenanceWindow.findById(window._id);
    expect(dbWindow).toBeNull();
  });

  it("should return 404 for nonexistent window", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/api/admin/maintenance/${fakeId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(404);

    expect(res.body.success).toBe(false);
  });

  it("should reject member", async () => {
    const window = await createMaintenance();
    const res = await request(app)
      .delete(`/api/admin/maintenance/${window._id}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .expect(403);

    expect(res.body.success).toBe(false);
  });

  it("should reject visitor", async () => {
    const window = await createMaintenance();
    const res = await request(app)
      .delete(`/api/admin/maintenance/${window._id}`)
      .expect(401);

    expect(res.body.success).toBe(false);
  });
});

// ─────────────────────────────────────────────
// Maintenance shows in availability
// ─────────────────────────────────────────────
describe("Maintenance impact on availability", () => {
  it("maintenance window should appear in availability response", async () => {
    await createMaintenance({
      startAt: "2026-08-25T08:00:00.000Z",
      endAt: "2026-08-25T12:00:00.000Z",
      reason: "Floor repair",
    });

    const res = await request(app)
      .get(`/api/spaces/${space._id}/availability?date=2026-08-25`)
      .expect(200);

    expect(res.body.data.maintenanceWindows).toHaveLength(1);
    expect(res.body.data.maintenanceWindows[0].reason).toBe("Floor repair");
  });
});
