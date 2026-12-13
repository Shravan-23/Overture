import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { EventCard } from "@/components/app/EventCard";
import { EventCalendarView } from "@/components/app/EventCalendarView";
import { BookDialog } from "@/components/app/BookDialog";
import { EventFilters } from "@/components/app/EventFilters";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
import { buildEventsCsv } from "@/lib/csv";
import type { BookingDto, EventDto } from "@/lib/types";

const baseEvent: EventDto = {
  id: "ev-100",
  event_code: "CNC-TEST-01",
  name: "Midnight Synth Concert",
  venue: "Mumbai Arena",
  category: "concert",
  starts_at: "2028-06-15T19:00:00.000Z",
  ticket_price: 1500,
  seats_available: 12,
  description: "Live electronic showcase",
  created_at: "2026-12-12T10:00:00.000Z",
};

function wrap(ui: React.ReactNode) {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("EventCard component", () => {
  it("enables booking for upcoming events with seats and opens detail modal on title click", () => {
    wrap(<EventCard event={baseEvent} />);
    const bookBtn = screen.getByRole("button", { name: /Book Midnight Synth Concert/i });
    expect(bookBtn).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Midnight Synth Concert" }));
    expect(screen.getByText(/Seat availability/i)).toBeInTheDocument();
  });

  it("disables Book button when event is sold out", () => {
    wrap(<EventCard event={{ ...baseEvent, seats_available: 0 }} />);
    const bookBtn = screen.getByRole("button", { name: /Book Midnight Synth Concert/i });
    expect(bookBtn).toBeDisabled();
    expect(bookBtn).toHaveTextContent(/Sold out/i);
  });

  it("disables Book button when event has already started", () => {
    wrap(<EventCard event={{ ...baseEvent, starts_at: "2020-01-01T18:00:00.000Z" }} />);
    const bookBtn = screen.getByRole("button", { name: /Book Midnight Synth Concert/i });
    expect(bookBtn).toBeDisabled();
    expect(bookBtn).toHaveTextContent(/Started/i);
  });
});

describe("BookDialog component", () => {
  it("increments and decrements ticket count and updates total price", () => {
    wrap(<BookDialog event={baseEvent} open={true} onOpenChange={() => {}} />);

    expect(screen.getByTestId("ticket-count")).toHaveTextContent("1");
    expect(screen.getByText("₹1,500.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /More tickets/i }));
    expect(screen.getByTestId("ticket-count")).toHaveTextContent("2");
    expect(screen.getByText("₹3,000.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Fewer tickets/i }));
    expect(screen.getByTestId("ticket-count")).toHaveTextContent("1");
  });
});

describe("EventFilters component", () => {
  it("triggers onChange when a category pill is clicked", () => {
    const onChange = vi.fn();
    wrap(<EventFilters value={{}} onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /^Concert$/i }));
    expect(onChange).toHaveBeenCalledWith({ category: "concert" });
  });
});

describe("EventCalendarView component", () => {
  it("renders events for their scheduled month and allows selecting a date", () => {
    wrap(<EventCalendarView events={[baseEvent]} />);
    expect(screen.getByText("June 2028")).toBeInTheDocument();
    expect(screen.getByText("Midnight Synth Concert")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /1 event/i }));
    expect(screen.getByText(/Events on 2028-06-/i)).toBeInTheDocument();
  });
});

describe("Calendar & CSV utilities", () => {
  it("builds a valid Google Calendar URL for a booking", () => {
    const booking: BookingDto = {
      id: "bk-12345678",
      tickets: 2,
      total_price: 3000,
      booked_at: "2026-12-12T10:00:00.000Z",
      status: "confirmed",
      event: baseEvent,
    };
    const url = buildGoogleCalendarUrl(booking);
    expect(url).toContain("https://calendar.google.com/calendar/render?");
    expect(url).toContain("action=TEMPLATE");
    expect(url).toContain("text=Midnight+Synth+Concert");
    expect(url).toContain("location=Mumbai+Arena");
  });

  it("builds a valid CSV inventory export", () => {
    const csv = buildEventsCsv([baseEvent]);
    expect(csv).toContain("Event Code,Name,Category,Venue,Starts At,Ticket Price,Seats Available");
    expect(csv).toContain("CNC-TEST-01,Midnight Synth Concert,concert,Mumbai Arena");
  });
});
