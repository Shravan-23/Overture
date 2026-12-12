import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { config } from "../config/env.js";

let dbInstance: DatabaseSync | null = null;

const SEED_EVENTS = [
  {
    id: "ab0eca24-129a-43dc-9d0d-579bc3d05717",
    event_code: "CNC-NEON-01",
    name: "Neon Horizon Live Tour",
    venue: "Jio World Garden, Mumbai",
    category: "concert",
    starts_at: "2027-03-14T19:30:00.000Z",
    ticket_price: 2499,
    seats_available: 120,
    description: "An open-air electronic and indie synth showcase beneath the Mumbai skyline.",
  },
  {
    id: "ee4daff1-76de-40c2-9969-b8f8af9217a2",
    event_code: "CNC-JAZZ-05",
    name: "Midnight Brass & Jazz Quartet",
    venue: "NCPA Tata Theatre, Mumbai",
    category: "concert",
    starts_at: "2027-04-02T20:00:00.000Z",
    ticket_price: 1800,
    seats_available: 45,
    description: "An intimate evening of contemporary brass arrangements and acoustic jazz improvisation.",
  },
  {
    id: "ffd686e1-66fe-4689-ba9f-f15cdeec92ad",
    event_code: "CNF-DEVX-02",
    name: "DevX Architecture Summit",
    venue: "Bangalore International Exhibition Centre",
    category: "conference",
    starts_at: "2027-04-18T09:00:00.000Z",
    ticket_price: 3999,
    seats_available: 240,
    description: "Two days of deep-dive engineering talks on distributed systems, AI tooling and platform reliability.",
  },
  {
    id: "4f37e512-334c-4059-acd6-5e7ac6b2d485",
    event_code: "CNF-PRD-07",
    name: "Product Craft Workshop",
    venue: "India Habitat Centre, New Delhi",
    category: "conference",
    starts_at: "2027-05-05T10:00:00.000Z",
    ticket_price: 1499,
    seats_available: 18,
    description: "Hands-on product discovery and design systems workshop led by senior practitioners.",
  },
  {
    id: "d86866ac-615a-4a75-9323-0bd7359e22fe",
    event_code: "SPT-IPL-03",
    name: "Floodlight T20 Derby",
    venue: "M. Chinnaswamy Stadium, Bengaluru",
    category: "sports",
    starts_at: "2027-05-21T14:00:00.000Z",
    ticket_price: 3200,
    seats_available: 350,
    description: "High-voltage evening T20 clash under stadium floodlights with full hospitality stands.",
  },
  {
    id: "01ca9a24-b2b6-4f6c-94bd-a5c5b38bbc64",
    event_code: "SPT-MAR-06",
    name: "Coastal Dawn Half Marathon",
    venue: "Marine Drive Promenade, Kochi",
    category: "sports",
    starts_at: "2027-06-06T05:30:00.000Z",
    ticket_price: 850,
    seats_available: 80,
    description: "21.1 km certified coastal run with timed chips, hydration stations and finisher medals.",
  },
  {
    id: "fa1b8d66-5c25-480d-ade9-546bbd31ca49",
    event_code: "THR-HAM-04",
    name: "The Glass Menagerie Revival",
    venue: "Prithvi Theatre, Mumbai",
    category: "theatre",
    starts_at: "2027-06-19T18:30:00.000Z",
    ticket_price: 950,
    seats_available: 14,
    description: "A minimalist stage revival featuring live chamber cello and atmospheric lighting.",
  },
  {
    id: "41ea5d9a-7e52-4802-985d-aba0c09f0078",
    event_code: "THR-COM-08",
    name: "Late Night Stand-Up Showcase",
    venue: "Canvas Laugh Club, Gurugram",
    category: "theatre",
    starts_at: "2027-07-03T21:00:00.000Z",
    ticket_price: 699,
    seats_available: 60,
    description: "Five headlining comics testing brand-new hour-long material in an intimate room.",
  },
];

export function initDatabase(
  dbPath: string,
  options: { seed?: boolean } = { seed: true },
): DatabaseSync {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'user')) DEFAULT 'user',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      event_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      venue TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('concert', 'conference', 'sports', 'theatre')),
      starts_at TEXT NOT NULL,
      ticket_price REAL NOT NULL CHECK (ticket_price >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      tickets INTEGER NOT NULL CHECK (tickets >= 1),
      total_price REAL NOT NULL CHECK (total_price >= 0),
      booked_at TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled')) DEFAULT 'confirmed'
    );

    CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
    CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
    CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
  `);

  if (options.seed) {
    ensureDefaultAdmin(db, config.admin);

    const countRow = db.prepare("SELECT COUNT(*) AS count FROM events").get() as { count: number };
    if (countRow.count === 0) {
      const insert = db.prepare(`
        INSERT INTO events (id, event_code, name, venue, category, starts_at, ticket_price, seats_available, description, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const now = new Date().toISOString();
      for (const ev of SEED_EVENTS) {
        insert.run(
          ev.id,
          ev.event_code,
          ev.name,
          ev.venue,
          ev.category,
          ev.starts_at,
          ev.ticket_price,
          ev.seats_available,
          ev.description,
          now,
        );
      }
    }
  }

  dbInstance = db;
  return db;
}

export function ensureDefaultAdmin(
  db: DatabaseSync,
  admin: { name: string; email: string; password: string },
): void {
  const existing = db
    .prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    .get() as { id: string } | undefined;
  if (existing) return;

  const hash = bcrypt.hashSync(admin.password, 10);
  db.prepare(
    "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)",
  ).run(crypto.randomUUID(), admin.name, admin.email.toLowerCase(), hash, new Date().toISOString());
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

