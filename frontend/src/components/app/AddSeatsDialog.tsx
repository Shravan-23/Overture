import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api-client";
import type { EventDto } from "@/lib/types";

export function AddSeatsDialog({ event, onClose }: { event: EventDto | null; onClose: () => void }) {
  const [seats, setSeats] = useState("50");
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => api.addSeats(event?.id ?? "", Number(seats)),
    onSuccess: () => {
      toast.success(`Added ${seats} seats`);
      void qc.invalidateQueries({ queryKey: ["events"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open={!!event} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add seats</DialogTitle>
          <DialogDescription>{event?.name} · currently {event?.seats_available} available</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="add-seats">Seats to add</Label>
          <Input id="add-seats" type="number" min={1} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} />
        </div>
        <DialogFooter>
          <Button onClick={() => m.mutate()} disabled={m.isPending}>Add seats</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
