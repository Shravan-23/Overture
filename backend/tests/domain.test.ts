import { describe, expect, it } from "vitest";
import {
  assertCanCancel,
  canBook,
  canCancel,
  computeTotal,
  parseEventInput,
  parseSearchParams,
  validateSeatsToAdd,
  validateTicketCount,
} from "../src/domain/rules.js";
import { DomainError } from "../src/domain/errors.js";

const NOW = new Date("2027-01-01T12:00:00Z");
const futureEvent = {
  starts_at: "2027-02-01T18:00:00Z",
  seats_available: 10,
  ticket_price: 500,
};
const pastEvent = {
  ...futureEvent,
  starts_at: "2026-12-01T18:00:00Z",
};

describe("ticket count validation", () => {
  it("accepts a whole number within available seats", () => {
    expect(validateTicketCount(2, 10)).toBe(2);
    expect(validateTicketCount(10, 10)).toBe(10);
  });

  it.each([0, -1, 1.5, "2", null, undefined])("rejects invalid ticket count: %s", (bad) => {
    expect(() => validateTicketCount(bad, 10)).toThrowError(/whole number/);
  });

  it("rejects requests exceeding seats available", () => {
    expect(() => validateTicketCount(11, 10)).toThrowError(/Not enough seats/);
  });
});

describe("booking availability", () => {
  it("allows booking an upcoming event with seats", () => {
    expect(canBook(futureEvent, NOW)).toBe(true);
  });

  it("blocks booking when sold out", () => {
    expect(canBook({ ...futureEvent, seats_available: 0 }, NOW)).toBe(false);
  });

  it("blocks booking when event has already started", () => {
    expect(canBook(pastEvent, NOW)).toBe(false);
  });
});

describe("total price calculation", () => {
  it("multiplies ticket price by ticket count rounded to 2 decimals", () => {
    expect(computeTotal(499.99, 3)).toBe(1499.97);
  });
});

describe("cancellation rules", () => {
  const booking = { user_id: "user-1", status: "confirmed" as const };

  it("allows the booking owner to cancel before the event starts", () => {
    expect(canCancel(booking, futureEvent, "user-1", NOW)).toBe(true);
  });

  it("forbids another user from cancelling", () => {
    expect(() => assertCanCancel(booking, futureEvent, "user-2", NOW)).toThrowError(/own bookings/);
  });

  it("forbids cancelling a booking twice", () => {
    expect(() =>
      assertCanCancel({ ...booking, status: "cancelled" }, futureEvent, "user-1", NOW),
    ).toThrowError(/already cancelled/);
  });

  it("forbids cancelling after the event has started", () => {
    expect(() => assertCanCancel(booking, pastEvent, "user-1", NOW)).toThrowError(/already started/);
  });
});

describe("add seats validation", () => {
  it("accepts positive integers", () => {
    expect(validateSeatsToAdd(50)).toBe(50);
  });

  it.each([0, -5, 2.5, "10"])("rejects %s", (bad) => {
    expect(() => validateSeatsToAdd(bad)).toThrow(DomainError);
  });
});

describe("event input parsing", () => {
  const validPayload = {
    event_code: "cnc-01",
    name: "Midnight Synth Concert",
    venue: "Indira Gandhi Indoor Stadium",
    category: "concert",
    starts_at: "2027-02-01T18:00:00.000Z",
    ticket_price: 1500,
    seats_available: 50,
  };

  it("normalises event codes to uppercase", () => {
    expect(parseEventInput(validPayload).event_code).toBe("CNC-01");
  });

  it("rejects unknown categories", () => {
    expect(() => parseEventInput({ ...validPayload, category: "circus" })).toThrow(DomainError);
  });

  it("rejects negative seat counts", () => {
    expect(() => parseEventInput({ ...validPayload, seats_available: -1 })).toThrow(DomainError);
  });

  it("supports partial updates", () => {
    expect(parseEventInput({ name: "Updated Name" }, true)).toEqual({ name: "Updated Name" });
  });
});

describe("search parameter parsing", () => {
  it("drops empty values and coerces numeric prices", () => {
    const filters = parseSearchParams(new URLSearchParams("q=jazz&minPrice=100&venue="));
    expect(filters).toEqual({ q: "jazz", minPrice: 100 });
  });

  it("rejects minPrice greater than maxPrice", () => {
    expect(() => parseSearchParams(new URLSearchParams("minPrice=500&maxPrice=100"))).toThrow(
      DomainError,
    );
  });
});

