/**
 * Domain error carrying an HTTP status and a stable machine-readable code.
 * Thrown by validators and mapped 1:1 to JSON error responses by the API layer.
 */
export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number = 400,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

/** Maps error codes raised by the database functions to user-friendly domain errors. */
const DB_ERROR_MAP: Record<string, { message: string; status: number }> = {
  UNAUTHENTICATED: { message: "You must be signed in.", status: 401 },
  FORBIDDEN: { message: "You are not allowed to do this.", status: 403 },
  INVALID_TICKETS: { message: "Tickets must be a whole number of at least 1.", status: 400 },
  INVALID_SEATS: { message: "Seats must be a whole number of at least 1.", status: 400 },
  EVENT_NOT_FOUND: { message: "Event not found.", status: 404 },
  BOOKING_NOT_FOUND: { message: "Booking not found.", status: 404 },
  EVENT_STARTED: { message: "This event has already started.", status: 409 },
  NOT_ENOUGH_SEATS: { message: "Not enough seats available.", status: 409 },
  ALREADY_CANCELLED: { message: "This booking is already cancelled.", status: 409 },
};

export function fromDatabaseError(err: { message?: string; code?: string } | null): DomainError {
  const raw = err?.message ?? "";
  if (err?.code === "23505") {
    return new DomainError("DUPLICATE_EVENT_CODE", "An event with this event code already exists.", 409);
  }
  const key = Object.keys(DB_ERROR_MAP).find((k) => raw.includes(k));
  if (key) {
    const m = DB_ERROR_MAP[key];
    if (m) return new DomainError(key, m.message, m.status);
  }
  return new DomainError("INTERNAL", "Something went wrong. Please try again.", 500);
}
