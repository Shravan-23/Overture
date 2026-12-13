import { ArrowUpRight, CalendarDays, MapPin, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CATEGORY_META } from "@/components/app/category";
import { getEventMedia } from "@/components/app/event-media";
import { canBook, hasStarted, isSoldOut } from "@/lib/domain/rules";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EventDto } from "@/lib/types";

export function getSeatBarPercentage(seatsAvailable: number): number {
  if (seatsAvailable <= 0) return 0;
  // Visual capacity scale against a standard 100-seat block (capped at 100%)
  return Math.min(100, Math.max(6, Math.round((seatsAvailable / 100) * 100)));
}

export function EventDetailDialog({
  event,
  open,
  onOpenChange,
  onBook,
}: {
  event: EventDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBook: () => void;
}) {
  const meta = CATEGORY_META[event.category];
  const media = getEventMedia(event);
  const started = hasStarted(event);
  const soldOut = isSoldOut(event);
  const bookable = canBook(event);
  const pct = getSeatBarPercentage(event.seats_available);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden rounded-xl p-0 sm:max-w-lg">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-brand">
          <img src={media.url} alt={media.alt} className="h-full w-full object-cover object-[50%_20%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-4 flex items-center gap-2">
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", meta.bg, meta.text)}>
              {meta.label}
            </span>
            <span className="rounded bg-black/60 px-2 py-0.5 font-mono text-[11px] text-white">
              {event.event_code}
            </span>
          </div>
        </div>

        <div className="space-y-5 p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-2xl font-extrabold leading-tight">
              {event.name}
            </DialogTitle>
            <DialogDescription className="pt-1 text-base leading-6 text-foreground/85">
              {event.description || "Live event experience hosted on Encore."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 rounded-lg border border-border bg-secondary/30 p-4 text-sm">
            <div className="flex items-center gap-2.5 text-foreground">
              <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
              <span>
                {formatDate(event.starts_at)} at {formatTime(event.starts_at)}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-foreground">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              <span>{event.venue}</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                <Ticket className="h-3.5 w-3.5 text-primary" />
                Seat availability
              </span>
              <span
                className={cn(
                  "font-mono font-semibold",
                  soldOut ? "text-destructive" : "text-foreground",
                )}
              >
                {soldOut ? "Sold out" : `${event.seats_available} seats left`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  soldOut
                    ? "bg-destructive"
                    : event.seats_available <= 20
                      ? "bg-accent"
                      : "bg-primary",
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <div>
              <div className="text-xs text-muted-foreground">Ticket price</div>
              <div className="font-display text-2xl font-extrabold">
                {formatPrice(event.ticket_price)}
              </div>
            </div>
            <Button
              size="lg"
              disabled={!bookable}
              onClick={() => {
                onOpenChange(false);
                onBook();
              }}
            >
              {soldOut ? "Sold out" : started ? "Started" : "Book tickets"}
              {bookable && <ArrowUpRight className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
