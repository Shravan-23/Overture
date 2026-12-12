import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { DomainError } from "../domain/errors.js";
import {
  assertCanCancel,
  computeTotal,
  hasStarted,
  validateTicketCount,
  type EventCategory,
} from "../domain/rules.js";
import type { EventRecord } from "./eventService.js";

export interface BookingDto {
  id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
  event: {
    id: string;
    event_code: string;
    name: string;
    venue: string;
    category: EventCategory;
    starts_at: string;
    ticket_price: number;
  } | null;
}

interface BookingJoinRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
  ev_id: string | null;
  ev_code: string | null;
  ev_name: string | null;
  ev_venue: string | null;
  ev_category: EventCategory | null;
  ev_starts_at: string | null;
  ev_ticket_price: number | null;
}

function mapBookingRow(row: BookingJoinRow): BookingDto {
  return {
    id: row.id,
    tickets: row.tickets,
    total_price: row.total_price,
    booked_at: row.booked_at,
    status: row.status,
    event: row.ev_id
      ? {
          id: row.ev_id,
          event_code: row.ev_code!,
          name: row.ev_name!,
          venue: row.ev_venue!,
          category: row.ev_category!,
          starts_at: row.ev_starts_at!,
          ticket_price: row.ev_ticket_price!,
        }
      : null,
  };
}

export class BookingService {
  constructor(private readonly db: DatabaseSync) {}

  bookTickets(eventId: string, userId: string, ticketsInput: unknown): BookingDto {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const event = this.db.prepare("SELECT * FROM events WHERE id = ?").get(eventId) as
        | EventRecord
        | undefined;
      if (!event) {
        throw new DomainError("NOT_FOUND", "Event not found.", 404);
      }

      if (hasStarted(event)) {
        throw new DomainError("EVENT_STARTED", "This event has already started.", 409);
      }

      const tickets = validateTicketCount(ticketsInput, event.seats_available);
      const totalPrice = computeTotal(event.ticket_price, tickets);
      const bookingId = crypto.randomUUID();
      const bookedAt = new Date().toISOString();

      this.db
        .prepare("UPDATE events SET seats_available = seats_available - ? WHERE id = ?")
        .run(tickets, eventId);

      this.db
        .prepare(
          `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`,
        )
        .run(bookingId, userId, eventId, tickets, totalPrice, bookedAt);

      this.db.exec("COMMIT");

      return {
        id: bookingId,
        tickets,
        total_price: totalPrice,
        booked_at: bookedAt,
        status: "confirmed",
        event: {
          id: event.id,
          event_code: event.event_code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          starts_at: event.starts_at,
          ticket_price: event.ticket_price,
        },
      };
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  listUserBookings(userId: string): BookingDto[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
           e.id AS ev_id, e.event_code AS ev_code, e.name AS ev_name,
           e.venue AS ev_venue, e.category AS ev_category,
           e.starts_at AS ev_starts_at, e.ticket_price AS ev_ticket_price
         FROM bookings b
         LEFT JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`,
      )
      .all(userId) as unknown as BookingJoinRow[];

    return rows.map(mapBookingRow);
  }

  cancelBooking(bookingId: string, userId: string): BookingDto {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const row = this.db
        .prepare(
          `SELECT
             b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
             e.id AS ev_id, e.event_code AS ev_code, e.name AS ev_name,
             e.venue AS ev_venue, e.category AS ev_category,
             e.starts_at AS ev_starts_at, e.ticket_price AS ev_ticket_price
           FROM bookings b
           LEFT JOIN events e ON e.id = b.event_id
           WHERE b.id = ?`,
        )
        .get(bookingId) as BookingJoinRow | undefined;

      if (!row || !row.ev_id) {
        throw new DomainError("NOT_FOUND", "Booking not found.", 404);
      }

      assertCanCancel(
        { user_id: row.user_id, status: row.status },
        { starts_at: row.ev_starts_at! },
        userId,
      );

      this.db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
      this.db
        .prepare("UPDATE events SET seats_available = seats_available + ? WHERE id = ?")
        .run(row.tickets, row.event_id);

      this.db.exec("COMMIT");

      return mapBookingRow({ ...row, status: "cancelled" });
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }
}

