import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, X, LayoutGrid, ArrowUpDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { EVENT_CATEGORIES, type EventCategory } from "@/lib/domain/rules";
import { CATEGORY_META } from "./category";

export type EventSort = "soonest" | "price_asc" | "price_desc" | "seats_desc";

export interface FilterValues {
  q?: string | undefined;
  venue?: string | undefined;
  category?: EventCategory | undefined;
  from?: string | undefined;
  to?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  sort?: EventSort | undefined;
}

/** Search + filter bar. Text fields are debounced before updating the URL. */
export function EventFilters({ value, onChange }: { value: FilterValues; onChange: (v: FilterValues) => void }) {
  const [q, setQ] = useState(value.q ?? "");
  const [venue, setVenue] = useState(value.venue ?? "");
  const [advanced, setAdvanced] = useState(Boolean(value.venue || value.from || value.to || value.minPrice || value.maxPrice));

  useEffect(() => {
    const t = setTimeout(() => {
      if ((value.q ?? "") !== q || (value.venue ?? "") !== venue) onChange({ ...value, q: q || undefined, venue: venue || undefined });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, venue]);

  const set = (patch: FilterValues) => onChange({ ...value, ...patch });
  const num = (s: string) => (s === "" ? undefined : Math.max(0, Number(s)));
  const active = Object.values(value).some((v) => v !== undefined && v !== "");

  return (
    <div>
      <div className="flex gap-2 sm:gap-3">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search events" placeholder="Search events, venues or event codes" className="h-12 bg-card pl-10 text-sm shadow-none" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <Button aria-label="Filters" variant={advanced ? "secondary" : "outline"} className="h-12 max-sm:w-12 max-sm:px-0" onClick={() => setAdvanced((a) => !a)} aria-expanded={advanced}>
            <SlidersHorizontal className="h-4 w-4" /> <span className="hidden sm:inline">Filters</span>
          </Button>
          {active && (
            <Button
              variant="ghost"
              aria-label="Clear"
              className="h-12 max-sm:w-10 max-sm:px-0"
              onClick={() => {
                setQ("");
                setVenue("");
                onChange({});
              }}
            >
              <X className="h-4 w-4" /> <span className="hidden sm:inline">Clear</span>
            </Button>
          )}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <div className="flex gap-2 overflow-x-auto [&>button]:shrink-0">
          <Button
            variant={!value.category ? "default" : "outline"}
            aria-pressed={!value.category}
            onClick={() => set({ category: undefined })}
            className="h-10 px-4"
          >
            <LayoutGrid /> All events
          </Button>
          {EVENT_CATEGORIES.map((c) => {
            const m = CATEGORY_META[c];
            const I = m.icon;
            const on = value.category === c;
            return (
              <Button
                variant={on ? "default" : "outline"}
                key={c}
                aria-pressed={on}
                onClick={() => set({ category: on ? undefined : c })}
                className={cn("h-10 px-4", on && "bg-primary text-primary-foreground")}
              >
                <I className="h-3.5 w-3.5" /> {m.label}
              </Button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
          <Select
            value={value.sort ?? "soonest"}
            onValueChange={(v) => set({ sort: v === "soonest" ? undefined : (v as EventSort) })}
          >
            <SelectTrigger aria-label="Sort events" className="h-10 w-[170px] bg-card">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="soonest">Soonest first</SelectItem>
              <SelectItem value="price_asc">Price: Low to High</SelectItem>
              <SelectItem value="price_desc">Price: High to Low</SelectItem>
              <SelectItem value="seats_desc">Most seats left</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {advanced && (
        <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="space-y-1 text-xs text-muted-foreground">Venue
            <Input placeholder="e.g. Mumbai" value={venue} onChange={(e) => setVenue(e.target.value)} />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">From date
            <Input type="date" value={value.from ?? ""} onChange={(e) => set({ from: e.target.value || undefined })} />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">To date
            <Input type="date" value={value.to ?? ""} onChange={(e) => set({ to: e.target.value || undefined })} />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">Min price (₹)
            <Input type="number" min={0} value={value.minPrice ?? ""} onChange={(e) => set({ minPrice: num(e.target.value) })} />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">Max price (₹)
            <Input type="number" min={0} value={value.maxPrice ?? ""} onChange={(e) => set({ maxPrice: num(e.target.value) })} />
          </label>
        </div>
      )}
    </div>
  );
}
