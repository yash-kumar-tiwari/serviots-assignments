const bcrypt = require("bcrypt");
const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });
require("dotenv").config({ path: path.join(__dirname, "../../../.env") });
const User = require("../models/User");
const Space = require("../models/Space");
const Booking = require("../models/Booking");
const MaintenanceWindow = require("../models/MaintenanceWindow");
const SpaceLock = require("../models/SpaceLock");

const BCRYPT_ROUNDS = 12;

/**
 * Local calendar datetime relative to today at the given hour/minute.
 * Matches the frontend booking UI (09:00–18:00 local slots).
 */
const atLocal = (dayOffset, hour, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const seedAll = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/serviots-booking"
    );
    console.log("Connected to MongoDB for seeding...");

    console.log("\nCleaning up existing data...");
    await SpaceLock.deleteMany({});
    await Booking.deleteMany({});
    await MaintenanceWindow.deleteMany({});
    await Space.deleteMany({});
    await User.deleteMany({});
    console.log("All collections cleared.");

    const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@serviots.com";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin123!";
    const adminName = process.env.SEED_ADMIN_NAME || "Admin";

    const memberEmail = process.env.SEED_MEMBER_EMAIL || "member@serviots.com";
    const memberPassword = process.env.SEED_MEMBER_PASSWORD || "Member123!";
    const memberName = process.env.SEED_MEMBER_NAME || "Jane Member";

    const member2Email = "member2@serviots.com";
    const member2Password = "Member123!";
    const member2Name = "Alex Member";

    console.log("\nCreating users...");
    const [admin, memberA, memberB] = await Promise.all([
      User.create({
        name: adminName,
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, BCRYPT_ROUNDS),
        role: "admin",
      }),
      User.create({
        name: memberName,
        email: memberEmail,
        passwordHash: await bcrypt.hash(memberPassword, BCRYPT_ROUNDS),
        role: "member",
      }),
      User.create({
        name: member2Name,
        email: member2Email,
        passwordHash: await bcrypt.hash(member2Password, BCRYPT_ROUNDS),
        role: "member",
      }),
    ]);
    console.log(`  Admin:    ${admin.email}`);
    console.log(`  Member A: ${memberA.email}`);
    console.log(`  Member B: ${memberB.email}`);

    console.log("\nCreating spaces...");
    const spaces = await Space.insertMany([
      {
        name: "Hot Desk A",
        type: "desk",
        capacity: 1,
        amenities: ["wifi", "monitor", "power_outlet", "natural_light"],
        description: "Single hot desk near the window",
        isActive: true,
      },
      {
        name: "Hot Desk B",
        type: "desk",
        capacity: 1,
        amenities: ["wifi", "power_outlet", "whiteboard", "ergonomic_chair"],
        description: "Free desk for new booking demos — keep clear of seed bookings",
        isActive: true,
      },
      {
        name: "Hot Desk C",
        type: "desk",
        capacity: 2,
        amenities: [
          "wifi",
          "dual_monitors",
          "power_outlet",
          "headphones",
          "ergonomic_chair",
        ],
        description: "Double desk for pair programming",
        isActive: true,
      },
      {
        name: "Focus Pod 1",
        type: "desk",
        capacity: 1,
        amenities: [
          "wifi",
          "monitor",
          "power_outlet",
          "noise_cancelling_headphones",
          "air_conditioning",
          "ergonomic_chair",
        ],
        description: "Enclosed pod for deep focus work",
        isActive: true,
      },
      {
        name: "Focus Pod 2",
        type: "desk",
        capacity: 2,
        amenities: [
          "wifi",
          "dual_monitors",
          "power_outlet",
          "standing_desk",
          "air_conditioning",
        ],
        description: "Larger enclosed pod",
        isActive: true,
      },
      {
        name: "Boardroom",
        type: "meeting_room",
        capacity: 12,
        amenities: [
          "wifi",
          "projector",
          "whiteboard",
          "video_conferencing",
          "speakerphone",
          "sound_system",
          "air_conditioning",
          "wheelchair_accessible",
        ],
        description: "Main boardroom for all-hands meetings",
        isActive: true,
      },
      {
        name: "Huddle Room",
        type: "meeting_room",
        capacity: 6,
        amenities: [
          "wifi",
          "tv_screen",
          "whiteboard",
          "video_conferencing",
          "webcam",
          "meeting_table",
        ],
        description: "Free room for new booking demos — keep clear of seed bookings",
        isActive: true,
      },
      {
        name: "Workshop Room",
        type: "meeting_room",
        capacity: 10,
        amenities: [
          "wifi",
          "projector",
          "whiteboard",
          "flipchart",
          "speakerphone",
          "sound_system",
          "coffee",
          "wheelchair_accessible",
        ],
        description: "Large room for workshops and training sessions",
        isActive: true,
      },
      {
        name: "Legacy Desk (Inactive)",
        type: "desk",
        capacity: 1,
        amenities: ["power_outlet"],
        description: "Deactivated desk — visible to admins with includeAll only",
        isActive: false,
      },
    ]);

    const byName = (name) => spaces.find((s) => s.name === name);
    const hotDeskA = byName("Hot Desk A");
    const hotDeskB = byName("Hot Desk B");
    const hotDeskC = byName("Hot Desk C");
    const focusPod1 = byName("Focus Pod 1");
    const focusPod2 = byName("Focus Pod 2");
    const boardroom = byName("Boardroom");
    const huddleRoom = byName("Huddle Room");
    const workshop = byName("Workshop Room");
    const inactiveDesk = byName("Legacy Desk (Inactive)");

    const activeCount = spaces.filter((s) => s.isActive).length;
    const inactiveCount = spaces.length - activeCount;
    spaces.forEach((s) => {
      console.log(
        `  ${s.isActive ? "Active" : "Inactive"}: ${s.name} (${s.type}, cap ${s.capacity})`
      );
    });

    // Free for demos: Hot Desk B, Huddle Room (no overlapping live bookings)
    console.log("\nCreating maintenance windows...");
    const maintenanceWindows = await MaintenanceWindow.insertMany([
      {
        space: hotDeskA._id,
        startAt: atLocal(-10, 9, 0),
        endAt: atLocal(-10, 17, 0),
        reason: "Keyboard and mouse replacement (past)",
        createdBy: admin._id,
      },
      {
        space: boardroom._id,
        startAt: atLocal(14, 9, 0),
        endAt: atLocal(14, 17, 0),
        reason: "Projector bulb replacement and screen calibration",
        createdBy: admin._id,
      },
      {
        space: focusPod2._id,
        startAt: atLocal(1, 13, 0),
        endAt: atLocal(1, 15, 0),
        reason: "AV cable inspection — blocks afternoon slots tomorrow",
        createdBy: admin._id,
      },
      {
        // Adjacent half-open: ends when next could start (no overlap with bookings below)
        space: workshop._id,
        startAt: atLocal(6, 9, 0),
        endAt: atLocal(6, 11, 0),
        reason: "Morning deep clean (adjacent to afternoon booking)",
        createdBy: admin._id,
      },
    ]);
    maintenanceWindows.forEach((mw) => {
      const spaceName = spaces.find((s) => s._id.equals(mw.space)).name;
      console.log(`  MW: ${spaceName} — ${mw.reason}`);
    });

    console.log("\nCreating bookings...");
    // Layout (no overlapping pending/approved on same space; no MW overlap):
    // Hot Desk A: approved tomorrow 09–12 (Member A) — cancel demo
    // Hot Desk C: pending day+2 10–12 (Member A) — approve/reject demo
    // Focus Pod 1: pending day+2 14–16 (Member B) — admin queue
    // Focus Pod 2: approved day+3 09–12 (Member A); MW is day+1 so OK
    // Boardroom: pending day+3 10–12 (Member B)
    // Workshop: approved day+6 11–14 (Member A) — adjacent to MW 09–11
    // Hot Desk A: rejected day+5 09–11 (Member B)
    // Hot Desk C: cancelled day+7 09–12 (Member A)
    // Focus Pod 1: approved day+8 09–11 (Member B)
    // Hot Desk A: cancelled (past-ish cancelledAt) day+9 14–16 (Member A)
    const bookingDocs = [
      {
        user: memberA._id,
        space: hotDeskA._id,
        startAt: atLocal(1, 9, 0),
        endAt: atLocal(1, 12, 0),
        status: "approved",
      },
      {
        user: memberA._id,
        space: hotDeskC._id,
        startAt: atLocal(2, 10, 0),
        endAt: atLocal(2, 12, 0),
        status: "pending",
      },
      {
        user: memberB._id,
        space: focusPod1._id,
        startAt: atLocal(2, 14, 0),
        endAt: atLocal(2, 16, 0),
        status: "pending",
      },
      {
        user: memberA._id,
        space: focusPod2._id,
        startAt: atLocal(3, 9, 0),
        endAt: atLocal(3, 12, 0),
        status: "approved",
      },
      {
        user: memberB._id,
        space: boardroom._id,
        startAt: atLocal(3, 10, 0),
        endAt: atLocal(3, 12, 0),
        status: "pending",
      },
      {
        user: memberA._id,
        space: workshop._id,
        startAt: atLocal(6, 11, 0),
        endAt: atLocal(6, 14, 0),
        status: "approved",
      },
      {
        user: memberB._id,
        space: hotDeskA._id,
        startAt: atLocal(5, 9, 0),
        endAt: atLocal(5, 11, 0),
        status: "rejected",
      },
      {
        user: memberA._id,
        space: hotDeskC._id,
        startAt: atLocal(7, 9, 0),
        endAt: atLocal(7, 12, 0),
        status: "cancelled",
        cancelledAt: atLocal(-1, 12, 0),
      },
      {
        user: memberB._id,
        space: focusPod1._id,
        startAt: atLocal(8, 9, 0),
        endAt: atLocal(8, 11, 0),
        status: "approved",
      },
      {
        user: memberA._id,
        space: hotDeskA._id,
        startAt: atLocal(9, 14, 0),
        endAt: atLocal(9, 16, 0),
        status: "cancelled",
        cancelledAt: atLocal(-2, 10, 0),
      },
      {
        user: memberB._id,
        space: workshop._id,
        startAt: atLocal(4, 13, 0),
        endAt: atLocal(4, 15, 0),
        status: "rejected",
      },
    ];

    const bookings = await Booking.insertMany(bookingDocs);
    const byStatus = { pending: 0, approved: 0, rejected: 0, cancelled: 0 };
    for (const b of bookings) {
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;
      const spaceName = spaces.find((s) => s._id.equals(b.space)).name;
      const who = b.user.equals(memberA._id) ? "Member A" : "Member B";
      console.log(
        `  [${b.status}] ${spaceName} — ${who} ${b.startAt.toLocaleString()}`
      );
    }

    console.log("\n========================================");
    console.log("  SEED COMPLETE — DEMO CREDENTIALS");
    console.log("========================================");
    console.log(`  Admin     ${adminEmail} / ${adminPassword}`);
    console.log(`  Member A  ${memberEmail} / ${memberPassword}`);
    console.log(`  Member B  ${member2Email} / ${member2Password}`);
    console.log("----------------------------------------");
    console.log(
      `  Spaces: ${spaces.length} (${activeCount} active, ${inactiveCount} inactive)`
    );
    console.log(`  Free to book: "${hotDeskB.name}", "${huddleRoom.name}"`);
    console.log(`  Inactive:     "${inactiveDesk.name}"`);
    console.log(`  Maintenance:  ${maintenanceWindows.length}`);
    console.log(
      `  Bookings:     ${bookings.length} (pending ${byStatus.pending}, approved ${byStatus.approved}, rejected ${byStatus.rejected}, cancelled ${byStatus.cancelled})`
    );
    console.log("----------------------------------------");
    console.log("  Try this:");
    console.log("  1. Visitor: browse /spaces, open Hot Desk B availability");
    console.log("  2. Member A: book Hot Desk B or Huddle Room");
    console.log("  3. Admin: approve/reject pending queue");
    console.log("  4. Member A: cancel approved Hot Desk A (tomorrow)");
    console.log("  5. Admin: view maintenance + inactive space (includeAll)");
    console.log("========================================\n");

    return { admin, memberA, memberB, spaces, bookings, maintenanceWindows };
  } catch (err) {
    console.error("Seeding failed:", err.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("Database connection closed.");
  }
};

const seedAdmin = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/serviots-booking"
    );
    const email = process.env.SEED_ADMIN_EMAIL || "admin@serviots.com";
    const password = process.env.SEED_ADMIN_PASSWORD || "Admin123!";
    const name = process.env.SEED_ADMIN_NAME || "Admin";

    const existing = await User.findOne({ email });
    if (existing) {
      existing.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      existing.role = "admin";
      await existing.save();
      console.log(`Admin "${email}" updated.`);
    } else {
      await User.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
        role: "admin",
      });
      console.log(`Admin "${email}" created.`);
    }
  } catch (err) {
    console.error("Admin seed failed:", err.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
};

module.exports = seedAll;
module.exports.seedAdmin = seedAdmin;
module.exports.seedAll = seedAll;

if (require.main === module) {
  seedAll();
}
