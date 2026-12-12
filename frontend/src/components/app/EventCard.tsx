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

export function EventCard({ event }: { event: EventDto }) {
  const [open, setOpen] = useState(false);
  const meta = CATEGORY_META[event.category];
  const media = getEventMedia(event);
  const started = hasStarted(event);
  const soldOut = isSoldOut(event);
  const bookable = canBook(event);
  const low = !soldOut && event.seats_available <= 20;
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow duration-200 hover:shadow-glow">
      <div className="relative aspect-[16/9] overflow-hidden bg-brand">
        <img src={media.url} alt={media.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-image-shade/10" />
        <div className="absolute left-4 top-4 min-w-12 rounded-md bg-card px-2.5 py-2 text-center shadow-sm">
          <div className="text-xl font-extrabold leading-none">{dayNum(event.starts_at)}</div>
          <div className="mt-1 text-[10px] font-bold uppercase text-muted-foreground">{monthShort(event.starts_at)}</div>
        </div>
        {(soldOut || started || low) && <span className={cn("absolute bottom-3 right-3 rounded px-2.5 py-1 text-xs font-bold", soldOut ? "bg-destructive text-destructive-foreground" : started ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground")}>{soldOut ? "Sold out" : started ? "Started" : "Few tickets left"}</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2"><span className={cn("text-xs font-bold uppercase", meta.text)}>{meta.label}</span><span className="font-mono text-[10px] text-muted-foreground">{event.event_code}</span></div>
        <h3 className="mt-2 min-h-14 text-lg font-extrabold leading-7">{event.name}</h3>
        <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">{event.description}</p>
        <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
          <li className="flex min-w-0 items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{event.venue}</span></li>
          <li className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 shrink-0" />{formatTime(event.starts_at)}<span className="ml-auto text-xs">{event.seats_available} seats left</span></li>
        </ul>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <div><span className="text-[11px] text-muted-foreground">From </span><span className="text-lg font-extrabold">{formatPrice(event.ticket_price)}</span></div>
          <Button size="sm" disabled={!bookable} onClick={() => setOpen(true)} aria-label={`Book ${event.name}`}>{soldOut ? "Sold out" : started ? "Started" : "Book tickets"}{bookable && <ArrowUpRight />}</Button>
        </div>
      </div>
      {bookable && <BookDialog event={event} open={open} onOpenChange={setOpen} />}
    </article>
  );
}
