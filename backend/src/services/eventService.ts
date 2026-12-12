import crypto from "node:crypto";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { DomainError, mapDatabaseError } from "../domain/errors.js";
import {
  parseEventInput,
  parseSearchParams,
  validateSeatsToAdd,
  type EventCategory,
} from "../domain/rules.js";

export interface EventRecord {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
  description: string;
  created_at: string;
}

export class EventService {
  constructor(private readonly db: DatabaseSync) {}

  listEvents(includePast = false): EventRecord[] {
    if (includePast) {
      return this.db
        .prepare("SELECT * FROM events ORDER BY starts_at ASC")
        .all() as unknown as EventRecord[];
    }
    const now = new Date().toISOString();
    return this.db
      .prepare("SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC")
      .all(now) as unknown as EventRecord[];
  }

  searchEvents(params: URLSearchParams): EventRecord[] {
    const filters = parseSearchParams(params);
    const clauses: string[] = ["starts_at > ?"];
    const values: SQLInputValue[] = [new Date().toISOString()];

    if (filters.q) {
      clauses.push("(name LIKE ? OR venue LIKE ? OR event_code LIKE ?)");
      const pattern = `%${filters.q}%`;
      values.push(pattern, pattern, pattern);
    }
    if (filters.venue) {
      clauses.push("venue LIKE ?");
      values.push(`%${filters.venue}%`);
    }
    if (filters.category) {
      clauses.push("category = ?");
      values.push(filters.category);
    }
    if (filters.from) {
      clauses.push("starts_at >= ?");
      values.push(new Date(filters.from).toISOString());
    }
    if (filters.to) {
      // Include the entire "to" date when a YYYY-MM-DD date string is supplied
      const end = new Date(filters.to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(filters.to)) {
        end.setUTCHours(23, 59, 59, 999);
      }
      clauses.push("starts_at <= ?");
      values.push(end.toISOString());
    }
    if (filters.minPrice !== undefined) {
      clauses.push("ticket_price >= ?");
      values.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      clauses.push("ticket_price <= ?");
      values.push(filters.maxPrice);
    }

    const sql = `SELECT * FROM events WHERE ${clauses.join(" AND ")} ORDER BY starts_at ASC`;
    return this.db.prepare(sql).all(...values) as unknown as EventRecord[];
  }

  createEvent(body: unknown): EventRecord {
    const input = parseEventInput(body, false);
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    try {
      this.db
        .prepare(
          `INSERT INTO events (id, event_code, name, venue, category, starts_at, ticket_price, seats_available, description, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          input.event_code!,
          input.name!,
          input.venue!,
          input.category!,
          input.starts_at!,
          input.ticket_price!,
          input.seats_available!,
          input.description ?? "",
          createdAt,
        );
    } catch (err) {
      throw mapDatabaseError(err);
    }

    return this.getByIdOrThrow(id);
  }

  updateEvent(id: string, body: unknown): EventRecord {
    this.getByIdOrThrow(id);
    const patch = parseEventInput(body, true);
    const entries = Object.entries(patch);
    if (entries.length === 0) {
      throw new DomainError("VALIDATION", "Provide at least one field to update.");
    }

    const sets = entries.map(([col]) => `${col} = ?`).join(", ");
    const values = entries.map(([, val]) => val as SQLInputValue);

    try {
      this.db.prepare(`UPDATE events SET ${sets} WHERE id = ?`).run(...values, id);
    } catch (err) {
      throw mapDatabaseError(err);
    }

    return this.getByIdOrThrow(id);
  }

  deleteEvent(id: string): void {
    const result = this.db.prepare("DELETE FROM events WHERE id = ?").run(id);
    if (result.changes === 0) {
      throw new DomainError("NOT_FOUND", "Event not found.", 404);
    }
  }

  addSeats(id: string, seatsInput: unknown): EventRecord {
    const seats = validateSeatsToAdd(seatsInput);
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const event = this.getByIdOrThrow(id);
      const updatedSeats = event.seats_available + seats;
      this.db.prepare("UPDATE events SET seats_available = ? WHERE id = ?").run(updatedSeats, id);
      this.db.exec("COMMIT");
      return { ...event, seats_available: updatedSeats };
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  private getByIdOrThrow(id: string): EventRecord {
    const row = this.db.prepare("SELECT * FROM events WHERE id = ?").get(id) as
      | EventRecord
      | undefined;
    if (!row) {
      throw new DomainError("NOT_FOUND", "Event not found.", 404);
    }
    return row;
  }
}

