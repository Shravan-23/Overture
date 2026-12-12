import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildQrMatrix, TicketPassDialog } from "@/components/app/TicketPassDialog";
import type { BookingDto } from "@/lib/types";

describe("TicketPassDialog", () => {
  it("generates a deterministic 21x21 QR matrix", () => {
    const a = buildQrMatrix("bk-1:CNC-NEON-01");
    const b = buildQrMatrix("bk-1:CNC-NEON-01");
    const c = buildQrMatrix("bk-2:CNC-NEON-01");
    expect(a).toHaveLength(21);
    expect(a[0]).toHaveLength(21);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it("renders booking pass details and QR code", () => {
    const booking: BookingDto = {
      id: "abcdef12-3456-7890-abcd-ef1234567890",
      tickets: 2,
      total_price: 4998,
      booked_at: "2026-12-12T10:00:00.000Z",
      status: "confirmed",
      event: {
        id: "ev-1",
        event_code: "CNC-NEON-01",
        name: "Neon Horizon Live Tour",
        venue: "Jio World Garden, Mumbai",
        category: "concert",
        starts_at: "2027-03-14T19:30:00.000Z",
        ticket_price: 2499,
      },
    };

    render(
      <TicketPassDialog
        booking={booking}
        holderName="Aarav Mehta"
        open={true}
        onOpenChange={() => {}}
      />,
    );

    expect(screen.getByText("Neon Horizon Live Tour")).toBeInTheDocument();
    expect(screen.getByText("Aarav Mehta")).toBeInTheDocument();
    expect(screen.getByText("REF #ABCDEF12")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /QR code for booking ABCDEF12/i })).toBeInTheDocument();
  });
});

