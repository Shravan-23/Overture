import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  CalendarX2,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Armchair,
  Ban,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RequireAuth } from "@/components/app/RequireAuth";
import { EventFormDialog } from "@/components/app/EventFormDialog";
import { AddSeatsDialog } from "@/components/app/AddSeatsDialog";
import { CATEGORY_META } from "@/components/app/category";
import { getEventMedia } from "@/components/app/event-media";
import { api } from "@/lib/api-client";
import { hasStarted } from "@/lib/domain/rules";
import { downloadEventsCsv } from "@/lib/csv";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EventDto } from "@/lib/types";

type StatusFilter = "all" | "upcoming" | "low" | "sold_out" | "past";

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "low", label: "Low seats" },
  { key: "sold_out", label: "Sold out" },
  { key: "past", label: "Past" },
];

function matchesStatus(event: EventDto, status: StatusFilter): boolean {
  const started = hasStarted(event);
  if (status === "upcoming") return !started;
  if (status === "low") return !started && event.seats_available > 0 && event.seats_available <= 20;
  if (status === "sold_out") return event.seats_available === 0;
  if (status === "past") return started;
  return true;
}

export function AdminPage() {
  return (
    <RequireAuth admin>
      <AdminContent />
    </RequireAuth>
  );
}

function AdminContent() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["events", "admin"],
    queryFn: () => api.listEvents(true),
  });
  const [editing, setEditing] = useState<EventDto | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [seatsFor, setSeatsFor] = useState<EventDto | null>(null);
  const [deleting, setDeleting] = useState<EventDto | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const del = useMutation({
    mutationFn: (id: string) => api.deleteEvent(id),
    onSuccess: () => {
      toast.success("Event deleted");
      void qc.invalidateQueries({ queryKey: ["events"] });
      void qc.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const events = data ?? [];
  const normalizedQuery = query.trim().toLowerCase();
  const filteredEvents = events.filter((e) => {
    if (!matchesStatus(e, status)) return false;
    if (!normalizedQuery) return true;
    return (
      e.name.toLowerCase().includes(normalizedQuery) ||
      e.event_code.toLowerCase().includes(normalizedQuery) ||
      e.venue.toLowerCase().includes(normalizedQuery) ||
      e.category.toLowerCase().includes(normalizedQuery)
    );
  });

  const upcomingCount = events.filter((e) => !hasStarted(e)).length;
  const soldOutCount = events.filter((e) => e.seats_available === 0).length;
  const totalSeats = events.reduce((s, e) => s + e.seats_available, 0);

  const stats = [
    {
      l: "Total events",
      v: events.length,
      sub: "Listed across all categories",
      i: Layers,
    },
    {
      l: "Upcoming",
      v: upcomingCount,
      sub: "Active for ticket sales",
      i: CalendarDays,
    },
    {
      l: "Seats open",
      v: totalSeats.toLocaleString("en-IN"),
      sub: "Remaining capacity",
      i: Armchair,
    },
    {
      l: "Sold out",
      v: soldOutCount,
      sub: soldOutCount > 0 ? "Needs seat top-up" : "All events have seats",
      i: Ban,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-bold uppercase text-primary">Event operations</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Manage events</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Monitor seat inventory, update listings, and launch new experiences.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(undefined);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New event
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-2 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        {stats.map(({ l, v, sub, i: I }) => (
          <div key={l} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {l}
              </span>
              <I className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 font-display text-3xl font-extrabold">{v}</div>
            <div className="mt-1 text-xs text-muted-foreground">{sub}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Filter admin events"
              placeholder="Search name, code, venue…"
              className="bg-card pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = status === tab.key;
              return (
                <Button
                  key={tab.key}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() => setStatus(tab.key)}
                  className="h-9"
                >
                  {tab.label}
                </Button>
              );
            })}
          </div>
        </div>
        <Button
          variant="outline"
          disabled={filteredEvents.length === 0}
          onClick={() => downloadEventsCsv(filteredEvents)}
          className="self-start lg:self-auto"
        >
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-border bg-card">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <CalendarX2 className="mx-auto h-9 w-9 text-muted-foreground" />
            <h3 className="mt-3 text-lg font-bold">No events match your filter</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search term or reset the status filter.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setQuery("");
                setStatus("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="hidden lg:table-cell">When</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Seats</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEvents.map((e) => {
                const m = CATEGORY_META[e.category];
                const media = getEventMedia(e);
                const started = hasStarted(e);
                const soldOut = e.seats_available === 0;
                const low = !started && !soldOut && e.seats_available <= 20;

                return (
                  <TableRow key={e.id} className={cn(started && "opacity-65")}>
                    <TableCell className="max-w-[20rem]">
                      <div className="flex items-center gap-3">
                        <img
                          src={media.url}
                          alt={media.alt}
                          className="hidden h-10 w-10 shrink-0 rounded-md object-cover sm:block"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{e.name}</div>
                          <div className="truncate font-mono text-[11px] text-muted-foreground">
                            {e.event_code} · <span className="font-sans">{e.venue}</span>
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-medium",
                          m.bg,
                          m.text,
                        )}
                      >
                        {m.label}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                      {formatDate(e.starts_at)} · {formatTime(e.starts_at)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPrice(e.ticket_price)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {soldOut ? (
                          <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                            Sold out
                          </span>
                        ) : started ? (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            Past
                          </span>
                        ) : low ? (
                          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                            Low
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            "font-mono font-semibold",
                            soldOut && "text-destructive",
                          )}
                        >
                          {e.seats_available}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Add seats"
                          aria-label={`Add seats to ${e.name}`}
                          onClick={() => setSeatsFor(e)}
                        >
                          <Armchair className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Edit event"
                          aria-label={`Edit ${e.name}`}
                          onClick={() => {
                            setEditing(e);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Delete event"
                          aria-label={`Delete ${e.name}`}
                          onClick={() => setDeleting(e)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <EventFormDialog event={editing} open={formOpen} onOpenChange={setFormOpen} />
      <AddSeatsDialog event={seatsFor} onClose={() => setSeatsFor(null)} />
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the event and all of its bookings permanently.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleting && del.mutate(deleting.id)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
