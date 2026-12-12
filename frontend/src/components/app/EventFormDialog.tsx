import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api-client";
import { EVENT_CATEGORIES, type EventCategory } from "@/lib/domain/rules";
import type { EventDto } from "@/lib/types";
import { CATEGORY_META } from "./category";

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

const empty = { event_code: "", name: "", venue: "", category: "concert" as EventCategory, starts_at: "", ticket_price: "", seats_available: "", description: "" };

/** Create / edit form for events (admin). Server validation errors are shown inline. */
export function EventFormDialog({ event, open, onOpenChange }: { event?: EventDto | undefined; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [f, setF] = useState(empty);
  const [error, setError] = useState("");
  const qc = useQueryClient();

  useEffect(() => {
    if (!open) return;
    setError("");
    setF(
      event
        ? {
            event_code: event.event_code, name: event.name, venue: event.venue, category: event.category,
            starts_at: toLocalInput(event.starts_at), ticket_price: String(event.ticket_price),
            seats_available: String(event.seats_available), description: event.description,
          }
        : empty,
    );
  }, [open, event]);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        ...f,
        starts_at: f.starts_at ? new Date(f.starts_at).toISOString() : "",
        ticket_price: Number(f.ticket_price),
        seats_available: Number(f.seats_available),
      };
      return event ? api.updateEvent(event.id, payload) : api.createEvent(payload);
    },
    onSuccess: () => {
      toast.success(event ? "Event updated" : "Event created");
      void qc.invalidateQueries({ queryKey: ["events"] });
      onOpenChange(false);
    },
    onError: (e: Error) => setError(e.message),
  });

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{event ? "Edit event" : "New event"}</DialogTitle>
          <DialogDescription>Event codes must be unique.</DialogDescription>
        </DialogHeader>
        <form
          id="event-form"
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="space-y-2"><Label htmlFor="ev-code">Event code</Label><Input id="ev-code" required value={f.event_code} onChange={set("event_code")} placeholder="CNC-2027-01" /></div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={f.category} onValueChange={(v) => setF((p) => ({ ...p, category: v as EventCategory }))}>
              <SelectTrigger aria-label="Category"><SelectValue /></SelectTrigger>
              <SelectContent>{EVENT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{CATEGORY_META[c].label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="ev-name">Name</Label><Input id="ev-name" required value={f.name} onChange={set("name")} /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="ev-venue">Venue</Label><Input id="ev-venue" required value={f.venue} onChange={set("venue")} /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="ev-date">Date and time</Label><Input id="ev-date" type="datetime-local" required value={f.starts_at} onChange={set("starts_at")} /></div>
          <div className="space-y-2"><Label htmlFor="ev-price">Ticket price (₹)</Label><Input id="ev-price" type="number" min={0} step="0.01" required value={f.ticket_price} onChange={set("ticket_price")} /></div>
          <div className="space-y-2"><Label htmlFor="ev-seats">Seats available</Label><Input id="ev-seats" type="number" min={0} step={1} required value={f.seats_available} onChange={set("seats_available")} /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="ev-desc">Description</Label><Textarea id="ev-desc" rows={3} value={f.description} onChange={set("description")} /></div>
        </form>
        {error && <p role="alert" className="rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="event-form" disabled={save.isPending}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {event ? "Save changes" : "Create event"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
