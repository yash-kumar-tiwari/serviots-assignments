const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const Space = require("../src/models/Space");
const Booking = require("../src/models/Booking");
const MaintenanceWindow = require("../src/models/MaintenanceWindow");
const SpaceLock = require("../src/models/SpaceLock");
const env = require("../src/config/env");
const { signAccessToken } = require("../src/utils/tokens");

let adminToken, memberAToken, memberBToken;
let adminId, memberAId, memberBId;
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
  await Booking.deleteMany({});
  await MaintenanceWindow.deleteMany({});
  await SpaceLock.deleteMany({});

  const bcryptRounds = 12;

  const admin = await User.create({
    name: "Admin",
    email: "admin@test.com",
    passwordHash: await bcrypt.hash("Admin123!", bcryptRounds),
    role: "admin",
  });
  adminId = admin._id;
  adminToken = signAccessToken(admin);

  const memberA = await User.create({
    name: "Member A",
    email: "membera@test.com",
    passwordHash: await bcrypt.hash("MemberA123!", bcryptRounds),
    role: "member",
  });
  memberAId = memberA._id;
  memberAToken = signAccessToken(memberA);

  const memberB = await User.create({
    name: "Member B",
    email: "memberb@test.com",
    passwordHash: await bcrypt.hash("MemberB123!", bcryptRounds),
    role: "member",
  });
  memberBId = memberB._id;
  memberBToken = signAccessToken(memberB);

  space = await Space.create({
    name: "Hot Desk 1",
    type: "desk",
    capacity: 1,
    amenities: ["WiFi"],
    description: "A hot desk",
    isActive: true,
  });
});

const futureDate = (hoursFromNow = 24) => {
  const d = new Date();
  d.setHours(d.getHours() + hoursFromNow, 0, 0, 0);
  return d;
};

const futureDateRange = (startHours = 24, durationHours = 1) => {
  return { startAt: futureDate(startHours), endAt: futureDate(startHours + durationHours) };
};

const createBookingViaApi = async (spaceId, startAt, endAt, token) => {
  return request(app)
    .post("/api/bookings")
    .set("Authorization", `Bearer ${token || memberAToken}`)
    .send({ space: spaceId.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() });
};

// ─────────────────────────────────────────────
// CREATE BOOKING — Normal
// ─────────────────────────────────────────────
describe("POST /api/bookings", () => {
  it("should create a booking successfully", async () => {
    const { startAt, endAt } = futureDateRange(24, 1);

    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("pending");
    expect(res.body.data.space).toBe(space._id.toString());
    expect(res.body.data.user).toBe(memberAId.toString());
  });

  it("should reject unauthenticated request", async () => {
    const { startAt, endAt } = futureDateRange(24, 1);
    await request(app)
      .post("/api/bookings")
      .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
      .expect(401);
  });

  it("should reject admin trying to book as member", async () => {
    const { startAt, endAt } = futureDateRange(24, 1);
    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
      .expect(403);
  });
});

// ─────────────────────────────────────────────
// VALIDATION
// ─────────────────────────────────────────────
describe("Booking Validation", () => {
  it("should reject past booking", async () => {
    const pastStart = new Date(Date.now() - 7200000);
    const pastEnd = new Date(Date.now() - 3600000);

    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .send({ space: space._id.toString(), startAt: pastStart.toISOString(), endAt: pastEnd.toISOString() })
      .expect(400);
  });

  it("should reject startAt >= endAt", async () => {
    const { startAt } = futureDateRange(24, 1);
    const endAt = new Date(startAt.getTime() - 3600000);

    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
      .expect(400);
  });

  it("should reject nonexistent space", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const { startAt, endAt } = futureDateRange(24, 1);

    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .send({ space: fakeId.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
      .expect(404);
  });

  it("should reject inactive space", async () => {
    space.isActive = false;
    await space.save();
    const { startAt, endAt } = futureDateRange(24, 1);

    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
      .expect(400);
  });

  it("should reject maintenance conflict", async () => {
    const { startAt, endAt } = futureDateRange(24, 2);

    await MaintenanceWindow.create({
      space: space._id,
      startAt,
      endAt,
      reason: "Cleaning",
      createdBy: adminId,
    });

    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
      .expect(409);
  });

  it("should reject invalid date format", async () => {
    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .send({ space: space._id.toString(), startAt: "not-a-date", endAt: "not-a-date" })
      .expect(400);
  });

  it("should reject booking exceeding max duration", async () => {
    const startAt = futureDate(24);
    const endAt = new Date(startAt.getTime() + 9 * 3600000);

    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
      .expect(400);

    expect(res.body.code).toBe("VALIDATION_ERROR");
  });
});

// ─────────────────────────────────────────────
// OVERLAP RULES
// ─────────────────────────────────────────────
describe("Booking Overlap Rules", () => {
  it("should allow adjacent bookings (09-11 + 11-12)", async () => {
    const base = futureDate(24);
    const startA = new Date(base);
    const endA = new Date(base.getTime() + 2 * 3600000);
    const startB = new Date(endA);
    const endB = new Date(startB.getTime() + 1 * 3600000);

    await createBookingViaApi(space._id, startA, endA, memberAToken).then((r) => expect(r.status).toBe(201));
    await createBookingViaApi(space._id, startB, endB, memberBToken).then((r) => expect(r.status).toBe(201));
  });

  it("should allow non-overlapping bookings (08-09 + 09-11)", async () => {
    const base = futureDate(24);
    const startA = new Date(base.getTime() - 1 * 3600000);
    const endA = new Date(base);
    const startB = new Date(base);
    const endB = new Date(base.getTime() + 2 * 3600000);

    await createBookingViaApi(space._id, startA, endA, memberAToken).then((r) => expect(r.status).toBe(201));
    await createBookingViaApi(space._id, startB, endB, memberBToken).then((r) => expect(r.status).toBe(201));
  });

  it("should reject overlapping booking (09-11 + 10-12)", async () => {
    const base = futureDate(24);
    const startA = new Date(base);
    const endA = new Date(base.getTime() + 2 * 3600000);
    const startB = new Date(base.getTime() + 1 * 3600000);
    const endB = new Date(base.getTime() + 3 * 3600000);

    await createBookingViaApi(space._id, startA, endA, memberAToken).then((r) => expect(r.status).toBe(201));

    const res = await createBookingViaApi(space._id, startB, endB, memberBToken);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("BOOKING_CONFLICT");
  });

  it("should reject fully contained booking", async () => {
    const base = futureDate(24);
    const startA = new Date(base);
    const endA = new Date(base.getTime() + 4 * 3600000);
    const startB = new Date(base.getTime() + 1 * 3600000);
    const endB = new Date(base.getTime() + 2 * 3600000);

    await createBookingViaApi(space._id, startA, endA, memberAToken).then((r) => expect(r.status).toBe(201));
    await createBookingViaApi(space._id, startB, endB, memberBToken).then((r) => expect(r.status).toBe(409));
  });

  it("should reject booking that fully contains existing", async () => {
    const base = futureDate(24);
    const startA = new Date(base.getTime() + 1 * 3600000);
    const endA = new Date(base.getTime() + 2 * 3600000);
    const startB = new Date(base);
    const endB = new Date(base.getTime() + 4 * 3600000);

    await createBookingViaApi(space._id, startA, endA, memberAToken).then((r) => expect(r.status).toBe(201));
    await createBookingViaApi(space._id, startB, endB, memberBToken).then((r) => expect(r.status).toBe(409));
  });

  it("should allow overlapping bookings for different spaces", async () => {
    const space2 = await Space.create({
      name: "Hot Desk 2",
      type: "desk",
      capacity: 1,
      isActive: true,
    });
    const { startAt, endAt } = futureDateRange(24, 2);

    await createBookingViaApi(space._id, startAt, endAt, memberAToken).then((r) => expect(r.status).toBe(201));
    await createBookingViaApi(space2._id, startAt, endAt, memberBToken).then((r) => expect(r.status).toBe(201));
  });
});

// ─────────────────────────────────────────────
// BOOKING QUERIES
// ─────────────────────────────────────────────
describe("Booking Queries", () => {
  let bookingId;

  beforeEach(async () => {
    const { startAt, endAt } = futureDateRange(24, 2);
    const res = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    bookingId = res.body.data._id;
  });

  it("should get my bookings", async () => {
    const res = await request(app)
      .get("/api/bookings/my")
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.bookings.length).toBe(1);
    expect(res.body.data.pagination.total).toBe(1);
  });

  it("should get my bookings with status filter", async () => {
    const res = await request(app)
      .get("/api/bookings/my?status=pending")
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(200);

    expect(res.body.data.bookings.length).toBe(1);
  });

  it("should get my bookings with empty result for wrong status", async () => {
    const res = await request(app)
      .get("/api/bookings/my?status=approved")
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(200);

    expect(res.body.data.bookings.length).toBe(0);
  });

  it("should get booking by id", async () => {
    const res = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(bookingId);
  });

  it("should reject accessing another member's booking", async () => {
    await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${memberBToken}`)
      .expect(403);
  });

  it("should allow admin to access any booking", async () => {
    const res = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
  });
});

// ─────────────────────────────────────────────
// CANCELLATION
// ─────────────────────────────────────────────
describe("PATCH /api/bookings/:id/cancel", () => {
  let bookingId;

  beforeEach(async () => {
    const { startAt, endAt } = futureDateRange(24, 2);
    const res = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    bookingId = res.body.data._id;
  });

  it("should cancel own pending booking", async () => {
    const res = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(200);

    expect(res.body.data.status).toBe("cancelled");
    expect(res.body.data.cancelledAt).toBeDefined();
  });

  it("should reject cancelling another member's booking", async () => {
    await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${memberBToken}`)
      .expect(403);
  });

  it("should reject cancelling already cancelled booking", async () => {
    await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(200);

    await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(400);
  });

  it("should reject cancelling nonexistent booking", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    await request(app)
      .patch(`/api/bookings/${fakeId}/cancel`)
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(404);
  });
});

// ─────────────────────────────────────────────
// AUTHORIZATION
// ─────────────────────────────────────────────
describe("Booking Authorization", () => {
  it("member cannot approve a booking", async () => {
    const { startAt, endAt } = futureDateRange(24, 1);
    const createRes = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    const bookingId = createRes.body.data._id;

    await request(app)
      .patch(`/api/admin/bookings/${bookingId}/approve`)
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(403);
  });

  it("member cannot reject a booking", async () => {
    const { startAt, endAt } = futureDateRange(24, 1);
    const createRes = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    const bookingId = createRes.body.data._id;

    await request(app)
      .patch(`/api/admin/bookings/${bookingId}/reject`)
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(403);
  });

  it("admin can access admin bookings endpoint", async () => {
    const res = await request(app)
      .get("/api/admin/bookings")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
  });

  it("member cannot access admin bookings endpoint", async () => {
    await request(app)
      .get("/api/admin/bookings")
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(403);
  });
});

// ─────────────────────────────────────────────
// ADMIN APPROVAL
// ─────────────────────────────────────────────
describe("Admin Approval / Rejection", () => {
  it("should approve pending booking", async () => {
    const { startAt, endAt } = futureDateRange(24, 2);
    const createRes = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    const bookingId = createRes.body.data._id;

    const res = await request(app)
      .patch(`/api/admin/bookings/${bookingId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.status).toBe("approved");
  });

  it("should reject pending booking", async () => {
    const { startAt, endAt } = futureDateRange(24, 2);
    const createRes = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    const bookingId = createRes.body.data._id;

    const res = await request(app)
      .patch(`/api/admin/bookings/${bookingId}/reject`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.status).toBe("rejected");
  });

  it("cannot approve already rejected booking", async () => {
    const { startAt, endAt } = futureDateRange(24, 2);
    const createRes = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    const bookingId = createRes.body.data._id;

    await request(app)
      .patch(`/api/admin/bookings/${bookingId}/reject`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    await request(app)
      .patch(`/api/admin/bookings/${bookingId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(400);
  });

  it("cannot approve already approved booking", async () => {
    const { startAt, endAt } = futureDateRange(24, 2);
    const createRes = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    const bookingId = createRes.body.data._id;

    await request(app)
      .patch(`/api/admin/bookings/${bookingId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    await request(app)
      .patch(`/api/admin/bookings/${bookingId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(400);
  });

  it("cannot approve cancelled booking", async () => {
    const { startAt, endAt } = futureDateRange(24, 2);
    const createRes = await createBookingViaApi(space._id, startAt, endAt, memberAToken);
    const bookingId = createRes.body.data._id;

    await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${memberAToken}`)
      .expect(200);

    await request(app)
      .patch(`/api/admin/bookings/${bookingId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(400);
  });

  it("should auto-reject overlapping pending bookings on approval", async () => {
    const base = futureDate(24);

    const bookingA = await Booking.create({
      user: memberAId,
      space: space._id,
      startAt: new Date(base),
      endAt: new Date(base.getTime() + 2 * 3600000),
      status: "pending",
    });

    const bookingB = await Booking.create({
      user: memberBId,
      space: space._id,
      startAt: new Date(base.getTime() + 1 * 3600000),
      endAt: new Date(base.getTime() + 3 * 3600000),
      status: "pending",
    });

    const res = await request(app)
      .patch(`/api/admin/bookings/${bookingA._id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.status).toBe("approved");

    const bookingBAfter = await Booking.findById(bookingB._id);
    expect(bookingBAfter.status).toBe("rejected");
  });

  it("should not reject non-overlapping pending bookings on approval", async () => {
    const base = futureDate(24);

    const bookingA = await Booking.create({
      user: memberAId,
      space: space._id,
      startAt: new Date(base),
      endAt: new Date(base.getTime() + 1 * 3600000),
      status: "pending",
    });

    const bookingB = await Booking.create({
      user: memberBId,
      space: space._id,
      startAt: new Date(base.getTime() + 2 * 3600000),
      endAt: new Date(base.getTime() + 3 * 3600000),
      status: "pending",
    });

    await request(app)
      .patch(`/api/admin/bookings/${bookingA._id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    const bookingBAfter = await Booking.findById(bookingB._id);
    expect(bookingBAfter.status).toBe("pending");
  });

  it("should reject approval when maintenance conflict exists", async () => {
    const { startAt, endAt } = futureDateRange(24, 2);

    const booking = await Booking.create({
      user: memberAId,
      space: space._id,
      startAt,
      endAt,
      status: "pending",
    });

    await MaintenanceWindow.create({
      space: space._id,
      startAt,
      endAt,
      reason: "Cleaning",
      createdBy: adminId,
    });

    const res = await request(app)
      .patch(`/api/admin/bookings/${booking._id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(409);

    const updatedBooking = await Booking.findById(booking._id);
    expect(updatedBooking.status).toBe("rejected");
  });

  it("admin list bookings supports pagination and filters", async () => {
    const { startAt, endAt } = futureDateRange(24, 1);
    await createBookingViaApi(space._id, startAt, endAt, memberAToken);

    const res = await request(app)
      .get("/api/admin/bookings?status=pending")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.bookings.length).toBe(1);
    expect(res.body.data.pagination.total).toBe(1);
  });

  it("should reject approval of nonexistent booking", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    await request(app)
      .patch(`/api/admin/bookings/${fakeId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(404);
  });
});

// ─────────────────────────────────────────────
// CONCURRENCY
// ─────────────────────────────────────────────
describe("Booking Concurrency", () => {
  it("should allow exactly one of N simultaneous bookings for the same slot", async () => {
    const { startAt, endAt } = futureDateRange(24, 1);

    const REQUEST_COUNT = 10;

    const promises = Array.from({ length: REQUEST_COUNT }).map(() =>
      request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${memberAToken}`)
        .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
    );

    const results = await Promise.all(promises);

    const successes = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);

    expect(successes.length).toBe(1);
    expect(conflicts.length).toBe(REQUEST_COUNT - 1);

    const dbBookings = await Booking.find({
      space: space._id,
      startAt,
      endAt,
    });
    expect(dbBookings.length).toBe(1);
  });

  it("should allow exactly one of N overlapping bookings", async () => {
    const base = futureDate(24);
    const startAt = new Date(base);
    const endAt = new Date(base.getTime() + 2 * 3600000);

    const REQUEST_COUNT = 8;

    const promises = Array.from({ length: REQUEST_COUNT }).map(() =>
      request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${memberAToken}`)
        .send({ space: space._id.toString(), startAt: startAt.toISOString(), endAt: endAt.toISOString() })
    );

    const results = await Promise.all(promises);

    const successes = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);

    expect(successes.length).toBe(1);
    expect(conflicts.length).toBe(REQUEST_COUNT - 1);
  });
});
