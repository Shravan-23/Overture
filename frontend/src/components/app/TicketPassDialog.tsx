import { CalendarDays, MapPin, Printer, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CATEGORY_META } from "@/components/app/category";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingDto } from "@/lib/types";

const GRID_SIZE = 21;

function isFinderCell(row: number, col: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= GRID_SIZE - 7;
  const inBottomLeft = row >= GRID_SIZE - 7 && col < 7;
  if (!inTopLeft && !inTopRight && !inBottomLeft) return false;

  const r = row >= GRID_SIZE - 7 ? row - (GRID_SIZE - 7) : row;
  const c = col >= GRID_SIZE - 7 ? col - (GRID_SIZE - 7) : col;
  return r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministic 21x21 QR-style matrix derived from the booking reference. */
export function buildQrMatrix(seedText: string): boolean[][] {
  let state = hashSeed(seedText);
  return Array.from({ length: GRID_SIZE }, (_, row) =>
    Array.from({ length: GRID_SIZE }, (_, col) => {
      if (isFinderCell(row, col)) return true;
      // Leave quiet margin around finder patterns
      if ((row === 7 && col < 8) || (col === 7 && row < 8)) return false;
      if ((row === 7 && col >= GRID_SIZE - 8) || (col === GRID_SIZE - 8 && row < 8)) return false;
      if ((row === GRID_SIZE - 8 && col < 8) || (col === 7 && row >= GRID_SIZE - 8)) return false;

      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return (state & 1) === 1;
    }),
  );
}

export function TicketPassDialog({
  booking,
  holderName,
  open,
  onOpenChange,
}: {
  booking: BookingDto;
  holderName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const ev = booking.event;
  if (!ev) return null;

  const meta = CATEGORY_META[ev.category];
  const matrix = buildQrMatrix(`${booking.id}:${ev.event_code}`);
  const refCode = booking.id.slice(0, 8).toUpperCase();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden rounded-xl p-0 sm:max-w-md">
        <div className="bg-brand px-6 py-5 text-brand-foreground">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-extrabold tracking-tight">
              overture<span className="text-accent">.</span> pass
            </span>
            <span className="rounded-full bg-accent/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
              {ev.event_code}
            </span>
          </div>
          <DialogHeader className="mt-3 text-left">
            <DialogTitle className="text-xl font-extrabold text-brand-foreground">
              {ev.name}
            </DialogTitle>
            <DialogDescription className="text-brand-muted">
              <span className={cn("font-semibold uppercase", meta.text)}>{meta.label}</span> ·
              Admit {booking.tickets} {booking.tickets === 1 ? "guest" : "guests"}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                Attendee
              </div>
              <div className="mt-0.5 font-semibold">{holderName || "Overture Member"}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                Total Paid
              </div>
              <div className="mt-0.5 font-display font-bold">
                {formatPrice(booking.total_price)}
              </div>
            </div>
            <div className="col-span-2 flex items-start gap-2 text-muted-foreground">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                {formatDate(ev.starts_at)} at {formatTime(ev.starts_at)}
              </span>
            </div>
            <div className="col-span-2 flex items-start gap-2 text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{ev.venue}</span>
            </div>
          </div>

          <div className="flex flex-col items-center rounded-lg border border-dashed border-border bg-secondary/40 p-4">
            <svg
              role="img"
              aria-label={`QR code for booking ${refCode}`}
              viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
              className="h-36 w-36 rounded bg-white p-2 shadow-xs"
            >
              {matrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#111827" />
                  ) : null,
                ),
              )}
            </svg>
            <div className="mt-3 flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
              <Ticket className="h-3.5 w-3.5 text-primary" />
              <span>REF #{refCode}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print pass
            </Button>
            <Button size="sm" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

