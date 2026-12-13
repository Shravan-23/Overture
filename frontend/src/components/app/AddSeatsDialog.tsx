import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api-client";
import type { EventDto } from "@/lib/types";

const SEAT_PRESETS = [10, 25, 50, 100] as const;

export function AddSeatsDialog({
  event,
  onClose,
}: {
  event: EventDto | null;
  onClose: () => void;
}) {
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
          <DialogDescription>
            {event?.name} · currently {event?.seats_available} available
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {SEAT_PRESETS.map((preset) => (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={seats === String(preset) ? "default" : "outline"}
                onClick={() => setSeats(String(preset))}
              >
                +{preset}
              </Button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="add-seats">Custom seat count</Label>
            <Input
              id="add-seats"
              type="number"
              min={1}
              step={1}
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => m.mutate()} disabled={m.isPending || Number(seats) < 1}>
            {m.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Add seats
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
