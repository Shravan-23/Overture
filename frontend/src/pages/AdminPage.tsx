import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Download, Pencil, Plus, Search, Trash2, Armchair, Ban, Layers } from "lucide-react";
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
import { api } from "@/lib/api-client";
import { hasStarted } from "@/lib/domain/rules";
import { downloadEventsCsv } from "@/lib/csv";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EventDto } from "@/lib/types";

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
  const filteredEvents = normalizedQuery
    ? events.filter(
        (e) =>
          e.name.toLowerCase().includes(normalizedQuery) ||
          e.event_code.toLowerCase().includes(normalizedQuery) ||
          e.venue.toLowerCase().includes(normalizedQuery) ||
          e.category.toLowerCase().includes(normalizedQuery),
      )
    : events;
  const stats = [
    { l: "Total events", v: events.length, i: Layers },
    { l: "Upcoming", v: events.filter((e) => !hasStarted(e)).length, i: CalendarDays },
    {
      l: "Seats open",
      v: events.reduce((s, e) => s + e.seats_available, 0).toLocaleString("en-IN"),
      i: Armchair,
    },
    { l: "Sold out", v: events.filter((e) => e.seats_available === 0).length, i: Ban },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-bold uppercase text-primary">Event operations</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Manage events</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Your listings, availability and event details.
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
      <div className="mt-8 grid grid-cols-2 gap-y-6 border-y border-border py-6 lg:grid-cols-4">
        {stats.map(({ l, v, i: I }) => (
          <div key={l} className="border-l border-border px-5 first:border-l-0">
            <I className="h-5 w-5 text-primary" />
            <div className="mt-3 font-display text-3xl font-bold">{v}</div>
            <div className="text-sm text-muted-foreground">{l}</div>
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Filter admin events"
            placeholder="Filter by name, code, venue or category…"
            className="bg-card pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          disabled={filteredEvents.length === 0}
          onClick={() => downloadEventsCsv(filteredEvents)}
        >
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>
      <div className="mt-4 overflow-hidden border-y border-border bg-card">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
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
                return (
                  <TableRow key={e.id} className={cn(hasStarted(e) && "opacity-60")}>
                    <TableCell className="max-w-[16rem]">
                      <div className="truncate font-medium">{e.name}</div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {e.event_code}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span className={cn("rounded-full px-2.5 py-1 text-xs", m.bg, m.text)}>
                        {m.label}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                      {formatDate(e.starts_at)} · {formatTime(e.starts_at)}
                    </TableCell>
                    <TableCell className="text-right">{formatPrice(e.ticket_price)}</TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-mono",
                        e.seats_available === 0 && "text-destructive",
                      )}
                    >
                      {e.seats_available}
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

