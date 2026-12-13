import crypto from "node:crypto";
import type { DbClient } from "../db/database.js";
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
  constructor(private readonly db: DbClient) {}

  async listEvents(includePast = false): Promise<EventRecord[]> {
    if (includePast) {
      return this.db.all<EventRecord>("SELECT * FROM events ORDER BY starts_at ASC");
    }
    const now = new Date().toISOString();
    return this.db.all<EventRecord>(
      "SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC",
      [now],
    );
  }

  async searchEvents(params: URLSearchParams): Promise<EventRecord[]> {
    const filters = parseSearchParams(params);
    const clauses: string[] = ["starts_at > ?"];
    const values: unknown[] = [new Date().toISOString()];

    if (filters.q) {
      clauses.push(
        "(LOWER(name) LIKE LOWER(?) OR LOWER(venue) LIKE LOWER(?) OR LOWER(event_code) LIKE LOWER(?))",
      );
      const pattern = `%${filters.q}%`;
      values.push(pattern, pattern, pattern);
    }
    if (filters.venue) {
      clauses.push("LOWER(venue) LIKE LOWER(?)");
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
    return this.db.all<EventRecord>(sql, values);
  }

  async createEvent(body: unknown): Promise<EventRecord> {
    const input = parseEventInput(body, false);
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    try {
      await this.db.run(
        `INSERT INTO events (id, event_code, name, venue, category, starts_at, ticket_price, seats_available, description, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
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
        ],
      );
    } catch (err) {
      throw mapDatabaseError(err);
    }

    return this.getByIdOrThrow(id);
  }

  async updateEvent(id: string, body: unknown): Promise<EventRecord> {
    await this.getByIdOrThrow(id);
    const patch = parseEventInput(body, true);
    const entries = Object.entries(patch);
    if (entries.length === 0) {
      throw new DomainError("VALIDATION", "Provide at least one field to update.");
    }

    const sets = entries.map(([col]) => `${col} = ?`).join(", ");
    const values = entries.map(([, val]) => val);

    try {
      await this.db.run(`UPDATE events SET ${sets} WHERE id = ?`, [...values, id]);
    } catch (err) {
      throw mapDatabaseError(err);
    }

    return this.getByIdOrThrow(id);
  }

  async deleteEvent(id: string): Promise<void> {
    const result = await this.db.run("DELETE FROM events WHERE id = ?", [id]);
    if (result.changes === 0) {
      throw new DomainError("NOT_FOUND", "Event not found.", 404);
    }
  }

  async addSeats(id: string, seatsInput: unknown): Promise<EventRecord> {
    const seats = validateSeatsToAdd(seatsInput);
    return this.db.transaction(async (tx) => {
      const event = await tx.get<EventRecord>("SELECT * FROM events WHERE id = ?", [id]);
      if (!event) {
        throw new DomainError("NOT_FOUND", "Event not found.", 404);
      }
      const updatedSeats = event.seats_available + seats;
      await tx.run("UPDATE events SET seats_available = ? WHERE id = ?", [updatedSeats, id]);
      return { ...event, seats_available: updatedSeats };
    });
  }

  private async getByIdOrThrow(id: string): Promise<EventRecord> {
    const row = await this.db.get<EventRecord>("SELECT * FROM events WHERE id = ?", [id]);
    if (!row) {
      throw new DomainError("NOT_FOUND", "Event not found.", 404);
    }
    return row;
  }
}
