import type { BookingDto } from "@/lib/types";

function toCalendarDate(iso: string): string {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

/** Builds a Google Calendar event creation URL for a confirmed booking. */
export function buildGoogleCalendarUrl(booking: BookingDto): string {
  const ev = booking.event;
  if (!ev) return "";

  const start = toCalendarDate(ev.starts_at);
  // Default 2-hour event duration when no explicit end time is stored
  const end = toCalendarDate(
    new Date(new Date(ev.starts_at).getTime() + 2 * 60 * 60 * 1000).toISOString(),
  );
  const ref = booking.id.slice(0, 8).toUpperCase();

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.name,
    dates: `${start}/${end}`,
    location: ev.venue,
    details: `Event Code: ${ev.event_code} | Tickets: ${booking.tickets} | Booking Ref: #${ref}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function openGoogleCalendar(booking: BookingDto): void {
  const url = buildGoogleCalendarUrl(booking);
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}
