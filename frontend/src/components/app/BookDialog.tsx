import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Minus, Plus, Loader2, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api-client";
import { computeTotal } from "@/lib/domain/rules";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import type { EventDto } from "@/lib/types";
import { getEventMedia } from "./event-media";

const MAX_PER_ORDER = 10;

export function BookDialog({
  event,
  open,
  onOpenChange,
}: {
  event: EventDto;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [tickets, setTickets] = useState(1);
  const [done, setDone] = useState(false);
  const qc = useQueryClient();
  const max = Math.min(MAX_PER_ORDER, event.seats_available);
  const media = getEventMedia(event);

  const mutation = useMutation({
    mutationFn: () => api.book(event.id, tickets),
    onSuccess: () => {
      setDone(true);
      toast.success(`Booked ${tickets} ticket${tickets > 1 ? "s" : ""} for ${event.name}`);
      void qc.invalidateQueries({ queryKey: ["events"] });
      void qc.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setTimeout(() => {
        setDone(false);
        setTickets(1);
      }, 200);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="overflow-hidden rounded-lg p-6 sm:max-w-md">
        {done ? (
          <div className="py-4 text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-secondary">
              <PartyPopper className="h-7 w-7 text-primary" />
            </div>
            <DialogTitle className="text-2xl">You're going!</DialogTitle>
            <DialogDescription className="mt-2">
              {tickets} × {event.name} · {formatDate(event.starts_at)}
            </DialogDescription>
            <div className="mt-6 flex justify-center gap-2">
              <Button variant="secondary" onClick={() => close(false)}>
                Keep browsing
              </Button>
              <Button asChild>
                <Link to="/bookings">View my bookings</Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <img src={media.url} alt={media.alt} className="h-36 w-full rounded-md object-cover" />
            <DialogHeader>
              <DialogTitle className="text-2xl">{event.name}</DialogTitle>
              <DialogDescription>
                {event.venue} · {formatDate(event.starts_at)} at {formatTime(event.starts_at)}
              </DialogDescription>
            </DialogHeader>
            <div className="border-y border-border py-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Tickets</div>
                  <div className="text-xs text-muted-foreground">
                    {event.seats_available} seats left · max {max} per order
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="Fewer tickets"
                    disabled={tickets <= 1}
                    onClick={() => setTickets((t) => t - 1)}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span
                    className="w-6 text-center font-mono text-xl font-semibold"
                    aria-live="polite"
                    data-testid="ticket-count"
                  >
                    {tickets}
                  </span>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="More tickets"
                    disabled={tickets >= max}
                    onClick={() => setTickets((t) => t + 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-dashed border-border pt-4">
                <span className="text-sm text-muted-foreground">
                  {formatPrice(event.ticket_price)} × {tickets}
                </span>
                <span className="font-display text-2xl font-bold">
                  {formatPrice(computeTotal(Number(event.ticket_price), tickets))}
                </span>
              </div>
            </div>
            <Button
              size="lg"
              className="h-12 w-full"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Confirm booking
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

