import type { BookingDto } from "@/lib/types";

function toIcsDate(iso: string): string {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/** Builds a standard RFC 5545 .ics calendar invite for a confirmed booking. */
export function buildBookingIcs(booking: BookingDto): string {
  const ev = booking.event;
  if (!ev) return "";

  const start = toIcsDate(ev.starts_at);
  // Default 2-hour event duration when no explicit end time is stored
  const end = toIcsDate(new Date(new Date(ev.starts_at).getTime() + 2 * 60 * 60 * 1000).toISOString());
  const stamp = toIcsDate(booking.booked_at);
  const ref = booking.id.slice(0, 8).toUpperCase();

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Overture//Event Ticket Booking//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${booking.id}@overture.events`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(ev.name)}`,
    `LOCATION:${escapeIcsText(ev.venue)}`,
    `DESCRIPTION:${escapeIcsText(`Event Code: ${ev.event_code} | Tickets: ${booking.tickets} | Ref: #${ref}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadBookingIcs(booking: BookingDto): void {
  const ics = buildBookingIcs(booking);
  if (!ics || !booking.event) return;

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${booking.event.event_code.toLowerCase()}-ticket.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
