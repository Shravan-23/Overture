import type { EventDto } from "@/lib/types";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Converts an array of events into a RFC 4180 CSV string for inventory export. */
export function buildEventsCsv(events: EventDto[]): string {
  const headers = [
    "Event Code",
    "Name",
    "Category",
    "Venue",
    "Starts At",
    "Ticket Price",
    "Seats Available",
  ];
  const rows = events.map((e) =>
    [
      e.event_code,
      e.name,
      e.category,
      e.venue,
      e.starts_at,
      e.ticket_price,
      e.seats_available,
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\r\n");
}

export function downloadEventsCsv(events: EventDto[]): void {
  const csv = buildEventsCsv(events);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "overture-events-inventory.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
