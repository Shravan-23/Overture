import { z } from "zod";
import { DomainError } from "./errors.js";

export const EVENT_CATEGORIES = ["concert", "conference", "sports", "theatre"] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventLike {
  starts_at: string;
  seats_available: number;
  ticket_price: number;
}

export interface BookingLike {
  user_id: string;
  status: "confirmed" | "cancelled";
}

export const eventInputSchema = z.object({
  event_code: z
    .string()
    .trim()
    .min(2, "Event code is required")
    .max(32)
    .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers and dashes only")
    .transform((s) => s.toUpperCase()),
  name: z.string().trim().min(2, "Name is required").max(120),
  venue: z.string().trim().min(2, "Venue is required").max(160),
  category: z.enum(EVENT_CATEGORIES),
  starts_at: z.iso.datetime({ offset: true, message: "Invalid date and time" }),
  ticket_price: z.number().min(0, "Price cannot be negative").max(1_000_000),
  seats_available: z.number().int("Seats must be a whole number").min(0).max(1_000_000),
  description: z.string().max(2000).optional(),
});

export type EventInput = z.infer<typeof eventInputSchema>;

/** Parses and validates an event payload. Set `partial=true` for PUT updates. */
export function parseEventInput(body: unknown, partial = false): Partial<EventInput> {
  const schema = partial ? eventInputSchema.partial() : eventInputSchema;
  const result = schema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new DomainError(
      "VALIDATION",
      issue ? `${issue.path.join(".")}: ${issue.message}` : "Invalid input",
    );
  }
  return Object.fromEntries(
    Object.entries(result.data).filter(([, value]) => value !== undefined),
  ) as Partial<EventInput>;
}

/** Ticket count must be a whole number >= 1 and must not exceed seats available. */
export function validateTicketCount(tickets: unknown, seatsAvailable: number): number {
  if (typeof tickets !== "number" || !Number.isInteger(tickets) || tickets < 1) {
    throw new DomainError("INVALID_TICKETS", "Tickets must be a whole number of at least 1.");
  }
  if (tickets > seatsAvailable) {
    throw new DomainError("NOT_ENOUGH_SEATS", "Not enough seats available.", 409);
  }
  return tickets;
}

/** Seats to add must be a whole number >= 1. */
export function validateSeatsToAdd(seats: unknown): number {
  if (typeof seats !== "number" || !Number.isInteger(seats) || seats < 1) {
    throw new DomainError("INVALID_SEATS", "Seats must be a whole number of at least 1.");
  }
  return seats;
}

export function hasStarted(event: Pick<EventLike, "starts_at">, now: Date = new Date()): boolean {
  return new Date(event.starts_at).getTime() <= now.getTime();
}

export function isSoldOut(event: Pick<EventLike, "seats_available">): boolean {
  return event.seats_available <= 0;
}

export function canBook(event: EventLike, now: Date = new Date()): boolean {
  return !isSoldOut(event) && !hasStarted(event, now);
}

/** Total price = ticket price at booking time * number of tickets, rounded to 2 decimals. */
export function computeTotal(ticketPrice: number, tickets: number): number {
  return Math.round(ticketPrice * tickets * 100) / 100;
}

/** Ensures only the booking owner can cancel, before the event starts, and only once. */
export function assertCanCancel(
  booking: BookingLike,
  event: Pick<EventLike, "starts_at">,
  userId: string,
  now: Date = new Date(),
): void {
  if (booking.user_id !== userId) {
    throw new DomainError("FORBIDDEN", "You can only cancel your own bookings.", 403);
  }
  if (booking.status === "cancelled") {
    throw new DomainError("ALREADY_CANCELLED", "This booking is already cancelled.", 409);
  }
  if (hasStarted(event, now)) {
    throw new DomainError("EVENT_STARTED", "This event has already started.", 409);
  }
}

export function canCancel(
  booking: BookingLike,
  event: Pick<EventLike, "starts_at">,
  userId: string,
  now: Date = new Date(),
): boolean {
  try {
    assertCanCancel(booking, event, userId, now);
    return true;
  } catch {
    return false;
  }
}

export const searchSchema = z.object({
  q: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
});

export type SearchFilters = z.infer<typeof searchSchema>;

export function parseSearchParams(params: URLSearchParams): SearchFilters {
  const raw: Record<string, string> = {};
  params.forEach((value, key) => {
    if (value.trim() !== "") raw[key] = value;
  });
  const result = searchSchema.safeParse(raw);
  if (!result.success) {
    throw new DomainError("VALIDATION", "Invalid search filters");
  }
  const filters = result.data;
  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    throw new DomainError("VALIDATION", "Minimum price cannot exceed maximum price");
  }
  return filters;
}

