import { afterEach, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createApp } from "../src/app.js";
import { closeDatabase, ensureDefaultAdmin, initDatabase } from "../src/db/database.js";

describe("Event Ticket Booking REST API", () => {
  let dbPath: string;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `encore-test-${Date.now()}-${Math.random().toString(16).slice(2)}.db`);
    const db = initDatabase(dbPath, { seed: false });
    ensureDefaultAdmin(db, {
      name: "System Admin",
      email: "admin@example.com",
      password: "AdminPassword123!",
    });
    app = createApp(db);
  });

  afterEach(() => {
    closeDatabase();
    for (const suffix of ["", "-wal", "-shm"]) {
      const target = `${dbPath}${suffix}`;
      if (fs.existsSync(target)) fs.unlinkSync(target);
    }
  });

  async function registerUser(name: string, email: string, password = "Password123!") {
    const res = await request(app).post("/api/auth/register").send({ name, email, password });
    return res;
  }

  async function loginAdmin() {
    return request(app)
      .post("/api/auth/login/admin")
      .send({ email: "admin@example.com", password: "AdminPassword123!" });
  }

  describe("Authentication & Roles", () => {
    it("registers public signups strictly as standard users", async () => {
      const first = await registerUser("Alice Member", "alice@example.com");
      expect(first.status).toBe(201);
      expect(first.body.access_token).toBeTruthy();
      expect(first.body.user.role).toBe("user");

      const second = await registerUser("Bob User", "bob@example.com");
      expect(second.status).toBe(201);
      expect(second.body.user.role).toBe("user");
    });

    it("rejects duplicate email registration with 409", async () => {
      await registerUser("Alice", "alice@example.com");
      const dup = await registerUser("Alice 2", "alice@example.com");
      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe("EMAIL_EXISTS");
    });

    it("logs in an existing user with valid credentials and rejects invalid ones", async () => {
      await registerUser("Alice", "alice@example.com", "Secret123!");
      const ok = await request(app)
        .post("/api/auth/login")
        .send({ email: "alice@example.com", password: "Secret123!" });
      expect(ok.status).toBe(200);
      expect(ok.body.access_token).toBeTruthy();

      const bad = await request(app)
        .post("/api/auth/login")
        .send({ email: "alice@example.com", password: "WrongPassword" });
      expect(bad.status).toBe(401);
    });

    it("enforces role separation on /api/auth/login/user and /api/auth/login/admin", async () => {
      await registerUser("Bob Member", "bob@example.com", "Secret123!");

      // Provisioned admin can use /login/admin, rejected on /login/user
      const adminOk = await loginAdmin();
      expect(adminOk.status).toBe(200);
      expect(adminOk.body.user.role).toBe("admin");

      const adminOnUser = await request(app)
        .post("/api/auth/login/user")
        .send({ email: "admin@example.com", password: "AdminPassword123!" });
      expect(adminOnUser.status).toBe(403);

      // Member can use /login/user, rejected on /login/admin
      const userOk = await request(app)
        .post("/api/auth/login/user")
        .send({ email: "bob@example.com", password: "Secret123!" });
      expect(userOk.status).toBe(200);
      expect(userOk.body.user.role).toBe("user");

      const userOnAdmin = await request(app)
        .post("/api/auth/login/admin")
        .send({ email: "bob@example.com", password: "Secret123!" });
      expect(userOnAdmin.status).toBe(403);
    });

    it("protects /api/events without a valid JWT", async () => {
      const res = await request(app).get("/api/events");
      expect(res.status).toBe(401);
    });
  });

  describe("Events Management & Search", () => {
    it("allows admin to create, update, add seats, and delete events while blocking non-admins", async () => {
      const admin = await loginAdmin();
      const member = await registerUser("Member", "member@example.com");
      const adminToken = admin.body.access_token as string;
      const memberToken = member.body.access_token as string;

      const payload = {
        event_code: "CNC-101",
        name: "Indie Rock Night",
        venue: "Mumbai Arena",
        category: "concert",
        starts_at: "2028-05-10T19:00:00.000Z",
        ticket_price: 1200,
        seats_available: 100,
        description: "Live indie rock showcase",
      };

      // Non-admin cannot create
      const forbidden = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${memberToken}`)
        .send(payload);
      expect(forbidden.status).toBe(403);

      // Admin can create
      const created = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(payload);
      expect(created.status).toBe(201);
      expect(created.body.event.event_code).toBe("CNC-101");
      const eventId = created.body.event.id as string;

      // Duplicate event code is rejected
      const duplicate = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(payload);
      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error.code).toBe("DUPLICATE_EVENT_CODE");

      // Update event
      const updated = await request(app)
        .put(`/api/events/${eventId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Indie Rock Night Deluxe" });
      expect(updated.status).toBe(200);
      expect(updated.body.event.name).toBe("Indie Rock Night Deluxe");

      // Add seats
      const seatsAdded = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(seatsAdded.status).toBe(200);
      expect(seatsAdded.body.event.seats_available).toBe(150);

      // Search events
      const searched = await request(app)
        .get("/api/events/search?q=Deluxe&category=concert&minPrice=1000&maxPrice=1500")
        .set("Authorization", `Bearer ${memberToken}`);
      expect(searched.status).toBe(200);
      expect(searched.body.events).toHaveLength(1);

      // Delete event
      const deleted = await request(app)
        .delete(`/api/events/${eventId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(deleted.status).toBe(204);
    });
  });

  describe("Booking & Cancellation Lifecycle", () => {
    it("books tickets, decreases seats, computes total price, and cancels returning seats", async () => {
      const admin = await loginAdmin();
      const alice = await registerUser("Alice", "alice@example.com");
      const bob = await registerUser("Bob", "bob@example.com");

      const eventRes = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${admin.body.access_token}`)
        .send({
          event_code: "CNF-202",
          name: "Tech Summit",
          venue: "Bengaluru Convention Centre",
          category: "conference",
          starts_at: "2028-06-15T09:00:00.000Z",
          ticket_price: 750,
          seats_available: 5,
          description: "Annual tech summit",
        });
      const eventId = eventRes.body.event.id as string;

      // Rejects booking more seats than available without changing seats
      const overbook = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set("Authorization", `Bearer ${alice.body.access_token}`)
        .send({ tickets: 6 });
      expect(overbook.status).toBe(409);

      // Alice books 2 tickets
      const booked = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set("Authorization", `Bearer ${alice.body.access_token}`)
        .send({ tickets: 2 });
      expect(booked.status).toBe(201);
      expect(booked.body.booking.tickets).toBe(2);
      expect(booked.body.booking.total_price).toBe(1500);
      expect(booked.body.booking.status).toBe("confirmed");
      const bookingId = booked.body.booking.id as string;

      // Seats decreased to 3
      const listAfterBook = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${alice.body.access_token}`);
      expect(listAfterBook.body.events[0].seats_available).toBe(3);

      // Bob cannot cancel Alice's booking
      const bobCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${bob.body.access_token}`);
      expect(bobCancel.status).toBe(403);

      // Alice cancels her booking
      const aliceCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${alice.body.access_token}`);
      expect(aliceCancel.status).toBe(200);
      expect(aliceCancel.body.booking.status).toBe("cancelled");

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${alice.body.access_token}`);
      expect(secondCancel.status).toBe(409);

      // Seats restored to 5
      const listAfterCancel = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${alice.body.access_token}`);
      expect(listAfterCancel.body.events[0].seats_available).toBe(5);
    });

    it("rejects booking past events", async () => {
      const admin = await loginAdmin();
      const user = await registerUser("User", "user@example.com");

      const pastEvent = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${admin.body.access_token}`)
        .send({
          event_code: "PST-01",
          name: "Past Show",
          venue: "Old Hall",
          category: "theatre",
          starts_at: "2020-01-01T18:00:00.000Z",
          ticket_price: 200,
          seats_available: 10,
        });

      const bookPast = await request(app)
        .post(`/api/events/${pastEvent.body.event.id}/book`)
        .set("Authorization", `Bearer ${user.body.access_token}`)
        .send({ tickets: 1 });
      expect(bookPast.status).toBe(409);
      expect(bookPast.body.error.code).toBe("EVENT_STARTED");
    });
  });
});

