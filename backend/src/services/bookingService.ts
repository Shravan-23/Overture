import crypto from "node:crypto";
import type { DbClient } from "../db/database.js";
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
  constructor(private readonly db: DbClient) {}

  async bookTickets(eventId: string, userId: string, ticketsInput: unknown): Promise<BookingDto> {
    return this.db.transaction(async (tx) => {
      const event = await tx.get<EventRecord>("SELECT * FROM events WHERE id = ?", [eventId]);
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

      const updated = await tx.run(
        "UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?",
        [tickets, eventId, tickets],
      );
      if (updated.changes === 0) {
        throw new DomainError("NOT_ENOUGH_SEATS", "Not enough seats available.", 409);
      }

      await tx.run(
        `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`,
        [bookingId, userId, eventId, tickets, totalPrice, bookedAt],
      );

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
    });
  }

  async listUserBookings(userId: string): Promise<BookingDto[]> {
    const rows = await this.db.all<BookingJoinRow>(
      `SELECT
         b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
         e.id AS ev_id, e.event_code AS ev_code, e.name AS ev_name,
         e.venue AS ev_venue, e.category AS ev_category,
         e.starts_at AS ev_starts_at, e.ticket_price AS ev_ticket_price
       FROM bookings b
       LEFT JOIN events e ON e.id = b.event_id
       WHERE b.user_id = ?
       ORDER BY b.booked_at DESC`,
      [userId],
    );

    return rows.map(mapBookingRow);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<BookingDto> {
    return this.db.transaction(async (tx) => {
      const row = await tx.get<BookingJoinRow>(
        `SELECT
           b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
           e.id AS ev_id, e.event_code AS ev_code, e.name AS ev_name,
           e.venue AS ev_venue, e.category AS ev_category,
           e.starts_at AS ev_starts_at, e.ticket_price AS ev_ticket_price
         FROM bookings b
         LEFT JOIN events e ON e.id = b.event_id
         WHERE b.id = ?`,
        [bookingId],
      );

      if (!row || !row.ev_id) {
        throw new DomainError("NOT_FOUND", "Booking not found.", 404);
      }

      assertCanCancel(
        { user_id: row.user_id, status: row.status },
        { starts_at: row.ev_starts_at! },
        userId,
      );

      await tx.run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [bookingId]);
      await tx.run("UPDATE events SET seats_available = seats_available + ? WHERE id = ?", [
        row.tickets,
        row.event_id,
      ]);

      return mapBookingRow({ ...row, status: "cancelled" });
    });
  }
}
