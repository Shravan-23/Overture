import { useState } from "react";
import { MapPin, Clock, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { canBook, hasStarted, isSoldOut } from "@/lib/domain/rules";
import { dayNum, formatPrice, formatTime, monthShort } from "@/lib/format";
import type { EventDto } from "@/lib/types";
import { CATEGORY_META } from "./category";
import { getEventMedia } from "./event-media";
import { BookDialog } from "./BookDialog";
import { EventDetailDialog, getSeatBarPercentage } from "./EventDetailDialog";

export function EventCard({ event }: { event: EventDto }) {
  const [bookOpen, setBookOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const meta = CATEGORY_META[event.category];
  const media = getEventMedia(event);
  const started = hasStarted(event);
  const soldOut = isSoldOut(event);
  const bookable = canBook(event);
  const low = !soldOut && event.seats_available <= 20;
  const seatPct = getSeatBarPercentage(event.seats_available);

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow duration-200 hover:shadow-glow">
      <button
        type="button"
        onClick={() => setDetailOpen(true)}
        aria-label={`View details for ${event.name}`}
        className="relative aspect-[16/9] w-full cursor-pointer overflow-hidden bg-brand text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <img
          src={media.url}
          alt={media.alt}
          loading="lazy"
          className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-image-shade/10" />
        <div className="absolute left-4 top-4 min-w-12 rounded-md bg-card px-2.5 py-2 text-center shadow-sm">
          <div className="text-xl font-extrabold leading-none">{dayNum(event.starts_at)}</div>
          <div className="mt-1 text-[10px] font-bold uppercase text-muted-foreground">
            {monthShort(event.starts_at)}
          </div>
        </div>
        {(soldOut || started || low) && (
          <span
            className={cn(
              "absolute bottom-3 right-3 rounded px-2.5 py-1 text-xs font-bold",
              soldOut
                ? "bg-destructive text-destructive-foreground"
                : started
                  ? "bg-muted text-muted-foreground"
                  : "bg-accent text-accent-foreground",
            )}
          >
            {soldOut ? "Sold out" : started ? "Started" : "Few tickets left"}
          </span>
        )}
      </button>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("text-xs font-bold uppercase", meta.text)}>{meta.label}</span>
          <span className="font-mono text-[10px] text-muted-foreground">{event.event_code}</span>
        </div>
        <h3 className="mt-2 min-h-14 text-lg font-extrabold leading-7">
          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="cursor-pointer text-left transition-colors hover:text-primary focus-visible:outline-none focus-visible:underline"
          >
            {event.name}
          </button>
        </h3>
        <p className="mt-1 line-clamp-2 min-h-11 text-sm leading-5 text-muted-foreground">
          {event.description}
        </p>
        <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
          <li className="flex min-w-0 items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">{event.venue}</span>
          </li>
          <li className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-primary" />
            {formatTime(event.starts_at)}
            <span className="ml-auto text-xs font-semibold text-foreground">
              {event.seats_available} seats left
            </span>
          </li>
        </ul>
        <div
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
          aria-hidden="true"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all",
              soldOut ? "bg-destructive" : low ? "bg-accent" : "bg-primary",
            )}
            style={{ width: `${seatPct}%` }}
          />
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
          <div>
            <span className="text-[11px] text-muted-foreground">From </span>
            <span className="text-lg font-extrabold">{formatPrice(event.ticket_price)}</span>
          </div>
          <Button
            size="sm"
            disabled={!bookable}
            onClick={() => setBookOpen(true)}
            aria-label={`Book ${event.name}`}
          >
            {soldOut ? "Sold out" : started ? "Started" : "Book tickets"}
            {bookable && <ArrowUpRight />}
          </Button>
        </div>
      </div>
      <EventDetailDialog
        event={event}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onBook={() => setBookOpen(true)}
      />
      {bookable && <BookDialog event={event} open={bookOpen} onOpenChange={setBookOpen} />}
    </article>
  );
}
