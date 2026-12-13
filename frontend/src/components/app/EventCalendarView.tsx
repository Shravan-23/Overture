import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CATEGORY_META } from "@/components/app/category";
import { getEventMedia } from "@/components/app/event-media";
import { BookDialog } from "@/components/app/BookDialog";
import { EventDetailDialog } from "@/components/app/EventDetailDialog";
import { canBook } from "@/lib/domain/rules";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EventDto } from "@/lib/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function EventCalendarView({ events }: { events: EventDto[] }) {
  const initialMonth = useMemo(() => {
    if (events.length > 0) {
      const first = new Date(events[0].starts_at);
      return new Date(first.getFullYear(), first.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [events]);

  const [cursor, setCursor] = useState<Date>(initialMonth);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [detailEvent, setDetailEvent] = useState<EventDto | null>(null);
  const [bookEvent, setBookEvent] = useState<EventDto | null>(null);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, EventDto[]>();
    for (const ev of events) {
      const key = dayKey(new Date(ev.starts_at));
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const activeMonthKey = monthKey(cursor);
  const visibleEvents = useMemo(() => {
    if (selectedDay) return eventsByDay.get(selectedDay) ?? [];
    return events.filter((e) => monthKey(new Date(e.starts_at)) === activeMonthKey);
  }, [events, eventsByDay, selectedDay, activeMonthKey]);

  const shiftMonth = (delta: number) => {
    setSelectedDay(null);
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="overflow-hidden rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" />
            <h3 className="text-lg font-extrabold">{monthLabel}</h3>
          </div>
          <div className="flex items-center gap-1.5">
            {selectedDay && (
              <Button variant="ghost" size="sm" onClick={() => setSelectedDay(null)}>
                All month
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-muted-foreground">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-2">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} className="h-16 sm:h-20" />;
            const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayEvents = eventsByDay.get(key) ?? [];
            const isSelected = selectedDay === key;

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDay(isSelected ? null : key)}
                className={cn(
                  "flex h-16 flex-col items-start justify-between rounded-lg border p-1.5 text-left transition-colors sm:h-20 sm:p-2",
                  isSelected
                    ? "border-primary bg-primary/10"
                    : dayEvents.length > 0
                      ? "border-primary/40 bg-secondary/40 hover:border-primary"
                      : "border-border/60 bg-background/50 hover:bg-secondary/30",
                )}
              >
                <span
                  className={cn(
                    "text-xs font-bold",
                    dayEvents.length > 0 ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {day}
                </span>
                {dayEvents.length > 0 && (
                  <span className="w-full truncate rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    {dayEvents.length} {dayEvents.length === 1 ? "event" : "events"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            {selectedDay ? `Events on ${selectedDay}` : `Schedule for ${monthLabel}`}
          </h3>
          <span className="text-xs text-muted-foreground">
            {visibleEvents.length} {visibleEvents.length === 1 ? "listing" : "listings"}
          </span>
        </div>

        {visibleEvents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
            <p className="text-sm font-semibold">No events on this date</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Select a highlighted date or switch months to explore more shows.
            </p>
          </div>
        ) : (
          visibleEvents.map((ev) => {
            const media = getEventMedia(ev);
            const meta = CATEGORY_META[ev.category];
            const bookable = canBook(ev);

            return (
              <div
                key={ev.id}
                className="flex gap-3.5 overflow-hidden rounded-xl border border-border bg-card p-3.5 transition-shadow hover:shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setDetailEvent(ev)}
                  className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-brand"
                >
                  <img src={media.url} alt={media.alt} className="h-full w-full object-cover" />
                </button>
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("text-[10px] font-bold uppercase", meta.text)}>
                        {meta.label}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {ev.seats_available} left
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailEvent(ev)}
                      className="mt-0.5 truncate text-left text-sm font-extrabold hover:text-primary"
                    >
                      {ev.name}
                    </button>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" /> {ev.venue}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {formatDate(ev.starts_at)} · {formatTime(ev.starts_at)}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold">{formatPrice(ev.ticket_price)}</span>
                      <Button
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        disabled={!bookable}
                        onClick={() => setBookEvent(ev)}
                      >
                        Book <ArrowUpRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {detailEvent && (
        <EventDetailDialog
          event={detailEvent}
          open={!!detailEvent}
          onOpenChange={(o) => !o && setDetailEvent(null)}
          onBook={() => {
            const target = detailEvent;
            setDetailEvent(null);
            setBookEvent(target);
          }}
        />
      )}
      {bookEvent && (
        <BookDialog
          event={bookEvent}
          open={!!bookEvent}
          onOpenChange={(o) => !o && setBookEvent(null)}
        />
      )}
    </div>
  );
}
