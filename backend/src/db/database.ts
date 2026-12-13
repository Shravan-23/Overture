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
    event_code: "CNC-LOLLA-27",
    name: "Lollapalooza India 2027",
    venue: "Mahalaxmi Race Course, Mumbai",
    category: "concert",
    starts_at: "2027-01-23T15:30:00.000Z",
    ticket_price: 6999,
    seats_available: 180,
    description: "Two-day multi-genre mega music festival featuring global headliners, indie artists, and massive stage productions.",
  },
  {
    id: "ee4daff1-76de-40c2-9969-b8f8af9217a2",
    event_code: "CNC-FOO-27",
    name: "Foo Fighters India Tour 2027",
    venue: "Jio World Garden, Mumbai",
    category: "concert",
    starts_at: "2027-01-31T19:00:00.000Z",
    ticket_price: 5499,
    seats_available: 65,
    description: "Rock icons Foo Fighters bring their full-throttle stadium arena tour to Mumbai for one unforgettable night.",
  },
  {
    id: "d86866ac-615a-4a75-9323-0bd7359e22fe",
    event_code: "SPT-IPL-27",
    name: "IPL 2027: RCB vs MI Opener",
    venue: "M. Chinnaswamy Stadium, Bengaluru",
    category: "sports",
    starts_at: "2027-03-10T14:00:00.000Z",
    ticket_price: 3500,
    seats_available: 320,
    description: "20th edition season opener under Bengaluru floodlights with full hospitality stands and electric atmosphere.",
  },
  {
    id: "01ca9a24-b2b6-4f6c-94bd-a5c5b38bbc64",
    event_code: "SPT-MAR-27",
    name: "Tata Mumbai Half Marathon 2027",
    venue: "Worli Sea Link Promenade, Mumbai",
    category: "sports",
    starts_at: "2027-01-17T05:30:00.000Z",
    ticket_price: 1200,
    seats_available: 95,
    description: "21.1 km timed coastal run across the Bandra-Worli Sea Link with hydration zones and finisher medals.",
  },
  {
    id: "41ea5d9a-7e52-4802-985d-aba0c09f0078",
    event_code: "THR-SAMAY-27",
    name: "Samay Raina: Unfiltered Live",
    venue: "IG Indoor Stadium, New Delhi",
    category: "theatre",
    starts_at: "2027-02-20T19:30:00.000Z",
    ticket_price: 1499,
    seats_available: 16,
    description: "Brand-new arena stand-up comedy special packed with rapid-fire crowd work and sharp storytelling.",
  },
  {
    id: "fa1b8d66-5c25-480d-ade9-546bbd31ca49",
    event_code: "THR-NMACC-27",
    name: "Mere Krishn: The Grand Musical",
    venue: "NMACC The Grand Theatre, Mumbai",
    category: "theatre",
    starts_at: "2027-03-05T18:30:00.000Z",
    ticket_price: 2200,
    seats_available: 42,
    description: "Large-scale theatrical spectacle blending live classical orchestra, choreography, and projection mapping.",
  },
  {
    id: "ffd686e1-66fe-4689-ba9f-f15cdeec92ad",
    event_code: "CNF-MLDS-27",
    name: "ML Developers Summit (MLDS) 2027",
    venue: "NIMHANS Convention Centre, Bengaluru",
    category: "conference",
    starts_at: "2027-03-16T09:00:00.000Z",
    ticket_price: 3499,
    seats_available: 210,
    description: "India's flagship Generative AI and LLM engineering summit featuring hands-on workshops and AI expo.",
  },
  {
    id: "4f37e512-334c-4059-acd6-5e7ac6b2d485",
    event_code: "CNF-GIDS-27",
    name: "Great International Developer Summit",
    venue: "J.N. Tata Auditorium, Bengaluru",
    category: "conference",
    starts_at: "2027-04-27T09:30:00.000Z",
    ticket_price: 4499,
    seats_available: 140,
    description: "Asia's premier polyglot software architecture, cloud-native, and platform engineering conference.",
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

