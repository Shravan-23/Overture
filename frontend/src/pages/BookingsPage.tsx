import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, MapPin, QrCode, TicketX, Ticket } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { RequireAuth } from "@/components/app/RequireAuth";
import { TicketPassDialog } from "@/components/app/TicketPassDialog";
import { CATEGORY_META } from "@/components/app/category";
import { getEventMedia } from "@/components/app/event-media";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api-client";
import { canCancel, hasStarted } from "@/lib/domain/rules";
import { openGoogleCalendar } from "@/lib/calendar";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingDto } from "@/lib/types";

type Tab = "upcoming" | "past" | "cancelled";

function bucket(b: BookingDto): Tab {
  if (b.status === "cancelled") return "cancelled";
  return b.event && hasStarted(b.event) ? "past" : "upcoming";
}

export function BookingsPage() {
  return (
    <RequireAuth>
      <BookingsContent />
    </RequireAuth>
  );
}

function BookingsContent() {
  const [tab, setTab] = useState<Tab>("upcoming");
  const { data, isLoading, error } = useQuery({
    queryKey: ["bookings", "me"],
    queryFn: api.myBookings,
  });
  const list = (data ?? []).filter((b) => bucket(b) === tab);
  const count = (t: Tab) => (data ?? []).filter((b) => bucket(b) === t).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="mb-2 text-xs font-bold uppercase text-primary">Your ticket collection</p>
      <h1 className="text-3xl font-extrabold sm:text-4xl">My Bookings</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        The moments you're looking forward to, all in one place.
      </p>
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="mt-6">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming ({count("upcoming")})</TabsTrigger>
          <TabsTrigger value="past">Past ({count("past")})</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled ({count("cancelled")})</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="mt-6 space-y-4">
        {error ? (
          <p role="alert" className="rounded-xl bg-destructive/15 p-4 text-destructive">
            {error.message}
          </p>
        ) : isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-lg" />)
        ) : list.length === 0 ? (
          <div className="border-y border-border px-5 py-14 text-center">
            <Ticket className="mx-auto h-10 w-10 text-muted-foreground" />
            <h3 className="mt-4 text-xl font-bold">Nothing here yet</h3>
            <p className="mt-1 text-muted-foreground">Find something worth showing up for.</p>
            <Button asChild className="mt-5">
              <Link to="/">Browse events</Link>
            </Button>
          </div>
        ) : (
          list.map((b) => <BookingTicket key={b.id} booking={b} />)
        )}
      </div>
    </div>
  );
}

function BookingTicket({ booking }: { booking: BookingDto }) {
  const qc = useQueryClient();
  const { session, name } = useAuth();
  const [passOpen, setPassOpen] = useState(false);
  const ev = booking.event;
  const cancellable =
    !!ev &&
    !!session &&
    canCancel({ user_id: session.user.id, status: booking.status }, ev, session.user.id);
  const cancel = useMutation({
    mutationFn: () => api.cancelBooking(booking.id),
    onSuccess: () => {
      toast.success("Booking cancelled — seats released");
      void qc.invalidateQueries({ queryKey: ["bookings"] });
      void qc.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!ev) return null;
  const meta = CATEGORY_META[ev.category];
  const media = getEventMedia(ev);
  const cancelled = booking.status === "cancelled";

  return (
    <article
      data-testid="booking"
      className={cn(
        "grid overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-[minmax(0,1fr)_auto]",
        cancelled && "opacity-70",
      )}
    >
      <div className="flex min-w-0 gap-5 p-5">
        <img
          src={media.url}
          alt={media.alt}
          className="hidden h-28 w-28 shrink-0 rounded-md object-cover sm:block"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className={cn("text-[11px] font-bold uppercase", meta.text)}>{meta.label}</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                cancelled ? "bg-destructive/20 text-destructive" : "bg-success/15 text-success",
              )}
            >
              {cancelled ? "Cancelled" : "Confirmed"}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-extrabold">{ev.name}</h3>
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{ev.venue}</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDate(ev.starts_at)} · {formatTime(ev.starts_at)}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {ev.event_code} · Booked {formatDate(booking.booked_at)}
          </p>
        </div>
      </div>
      <div className="ticket-notch relative flex items-center justify-between gap-6 border-t border-dashed border-border p-5 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
        <div className="sm:text-right">
          <div className="text-xs text-muted-foreground">
            {booking.tickets} ticket{booking.tickets > 1 ? "s" : ""}
          </div>
          <div className="font-display text-2xl font-bold">{formatPrice(booking.total_price)}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!cancelled && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setPassOpen(true)}>
                <QrCode className="h-4 w-4" /> View pass
              </Button>
              <Button variant="outline" size="sm" onClick={() => openGoogleCalendar(booking)}>
                <CalendarPlus className="h-4 w-4" /> Add to Calendar
              </Button>
            </>
          )}
          {cancellable && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={cancel.isPending}>
                  <TicketX className="h-4 w-4" /> Cancel
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your {booking.tickets} ticket{booking.tickets > 1 ? "s" : ""} for {ev.name} will
                    be released. This can't be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep booking</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => cancel.mutate()}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Yes, cancel
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
      {!cancelled && (
        <TicketPassDialog
          booking={booking}
          holderName={name}
          open={passOpen}
          onOpenChange={setPassOpen}
        />
      )}
    </article>
  );
}

