import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import pg from "pg";
import { config } from "../config/env.js";

export interface DbExecutor {
  get<T>(sql: string, params?: unknown[]): Promise<T | undefined>;
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
}

export interface DbClient extends DbExecutor {
  transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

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
    description:
      "Two-day multi-genre mega music festival featuring global headliners, indie artists, and massive stage productions.",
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
    description:
      "Rock icons Foo Fighters bring their full-throttle stadium arena tour to Mumbai for one unforgettable night.",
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
    description:
      "20th edition season opener under Bengaluru floodlights with full hospitality stands and electric atmosphere.",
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
    description:
      "21.1 km timed coastal run across the Bandra-Worli Sea Link with hydration zones and finisher medals.",
  },
  {
    id: "41ea5d9a-7e52-4802-985d-aba0c09f0078",
    event_code: "THR-SAMAY-27",
    name: "India's Got Latent Live — Samay Raina",
    venue: "IG Indoor Stadium, New Delhi",
    category: "theatre",
    starts_at: "2027-02-20T19:30:00.000Z",
    ticket_price: 1499,
    seats_available: 16,
    description:
      "Live arena taping of India's Got Latent hosted by Samay Raina with celebrity guest judges, unfiltered talent acts, and live audience scoring.",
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
    description:
      "Large-scale theatrical spectacle blending live classical orchestra, choreography, and projection mapping.",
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
    description:
      "India's flagship Generative AI and LLM engineering summit featuring hands-on workshops and AI expo.",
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
    description:
      "Asia's premier polyglot software architecture, cloud-native, and platform engineering conference.",
  },
  {
    id: "b7c92a14-8e21-4d30-9f1a-6c4d8e201101",
    event_code: "CNC-ARIJIT-27",
    name: "Arijit Singh Live in Concert",
    venue: "DY Patil Stadium, Navi Mumbai",
    category: "concert",
    starts_at: "2027-02-14T19:00:00.000Z",
    ticket_price: 4999,
    seats_available: 250,
    description:
      "An unforgettable Valentine's night stadium concert featuring Arijit Singh with a 40-piece live symphony orchestra.",
  },
  {
    id: "c8d03b25-9f32-4e41-8a2b-7d5e9f302202",
    event_code: "THR-ZAKIR-27",
    name: "Zakir Khan: Tathastu Live",
    venue: "Siri Fort Auditorium, New Delhi",
    category: "theatre",
    starts_at: "2027-03-20T19:30:00.000Z",
    ticket_price: 1799,
    seats_available: 19,
    description:
      "Heartfelt storytelling, poetry, and signature observational comedy from India's most beloved storyteller.",
  },
  {
    id: "d9e14c36-af43-4f52-9b3c-8e6fa0403303",
    event_code: "SPT-IND-27",
    name: "India vs Australia T20I Clash",
    venue: "Wankhede Stadium, Mumbai",
    category: "sports",
    starts_at: "2027-04-04T14:00:00.000Z",
    ticket_price: 2999,
    seats_available: 410,
    description:
      "High-stakes international T20 showdown under the iconic Wankhede floodlights.",
  },
  {
    id: "eaf25d47-b054-4a63-8c4d-9f70b1504404",
    event_code: "CNF-KUBE-27",
    name: "KubeCon + CloudNativeCon India",
    venue: "BIEC Exhibition Centre, Bengaluru",
    category: "conference",
    starts_at: "2027-05-14T09:00:00.000Z",
    ticket_price: 5999,
    seats_available: 175,
    description:
      "The Cloud Native Computing Foundation's flagship gathering for Kubernetes, platform engineering, and AI infrastructure.",
  },
];

function toPgPlaceholders(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

class PostgresClient implements DbClient {
  private readonly pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString, ssl: { rejectUnauthorized: false } });
  }

  async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    const res = await this.pool.query(toPgPlaceholders(sql), params);
    return res.rows[0] as T | undefined;
  }

  async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.pool.query(toPgPlaceholders(sql), params);
    return res.rows as T[];
  }

  async run(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
    const res = await this.pool.query(toPgPlaceholders(sql), params);
    return { changes: res.rowCount ?? 0 };
  }

  async transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    const tx: DbExecutor = {
      get: async <R>(sql: string, params: unknown[] = []) => {
        const res = await client.query(toPgPlaceholders(sql), params);
        return res.rows[0] as R | undefined;
      },
      all: async <R>(sql: string, params: unknown[] = []) => {
        const res = await client.query(toPgPlaceholders(sql), params);
        return res.rows as R[];
      },
      run: async (sql: string, params: unknown[] = []) => {
        const res = await client.query(toPgPlaceholders(sql), params);
        return { changes: res.rowCount ?? 0 };
      },
    };
    try {
      await client.query("BEGIN");
      const result = await fn(tx);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

async function createSqliteClient(dbPath: string): Promise<DbClient> {
  const { DatabaseSync } = await import("node:sqlite");
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const raw = new DatabaseSync(dbPath);
  raw.exec("PRAGMA journal_mode = WAL;");
  raw.exec("PRAGMA foreign_keys = ON;");

  const exec: DbExecutor = {
    async get<T>(sql: string, params: unknown[] = []) {
      return raw.prepare(sql).get(...(params as never[])) as T | undefined;
    },
    async all<T>(sql: string, params: unknown[] = []) {
      return raw.prepare(sql).all(...(params as never[])) as unknown as T[];
    },
    async run(sql: string, params: unknown[] = []) {
      const res = raw.prepare(sql).run(...(params as never[]));
      return { changes: Number(res.changes) };
    },
  };

  return {
    ...exec,
    async transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      raw.exec("BEGIN IMMEDIATE");
      try {
        const result = await fn(exec);
        raw.exec("COMMIT");
        return result;
      } catch (err) {
        raw.exec("ROLLBACK");
        throw err;
      }
    },
    async close() {
      raw.close();
    },
  };
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user')) DEFAULT 'user',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    event_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    venue TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('concert', 'conference', 'sports', 'theatre')),
    starts_at TEXT NOT NULL,
    ticket_price DOUBLE PRECISION NOT NULL CHECK (ticket_price >= 0),
    seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
    description TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    tickets INTEGER NOT NULL CHECK (tickets >= 1),
    total_price DOUBLE PRECISION NOT NULL CHECK (total_price >= 0),
    booked_at TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled')) DEFAULT 'confirmed'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at)`,
  `CREATE INDEX IF NOT EXISTS idx_events_category ON events(category)`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id)`,
];

export async function ensureDefaultAdmin(
  db: DbClient,
  admin: { name: string; email: string; password: string },
): Promise<void> {
  const existing = await db.get<{ id: string }>(
    "SELECT id FROM users WHERE role = 'admin' LIMIT 1",
  );
  if (existing) return;

  const hash = bcrypt.hashSync(admin.password, 10);
  await db.run(
    "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)",
    [crypto.randomUUID(), admin.name, admin.email.toLowerCase(), hash, new Date().toISOString()],
  );
}

export async function initDatabase(
  dbPathOrUrl: string,
  options: { seed?: boolean; databaseUrl?: string } = { seed: true },
): Promise<DbClient> {
  const pgUrl = options.databaseUrl ?? config.databaseUrl;
  const db = pgUrl
    ? new PostgresClient(pgUrl)
    : await createSqliteClient(dbPathOrUrl || config.dbPath);

  for (const stmt of SCHEMA_STATEMENTS) {
    await db.run(stmt);
  }

  if (options.seed) {
    await ensureDefaultAdmin(db, config.admin);

    const countRow = await db.get<{ count: number | string }>(
      "SELECT COUNT(*) AS count FROM events",
    );
    if (Number(countRow?.count ?? 0) === 0) {
      const now = new Date().toISOString();
      for (const ev of SEED_EVENTS) {
        await db.run(
          `INSERT INTO events (id, event_code, name, venue, category, starts_at, ticket_price, seats_available, description, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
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
          ],
        );
      }
    }
  }

  return db;
}
