import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarX2, Ticket, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EventCard } from "@/components/app/EventCard";
import { EventFilters, type EventSort, type FilterValues } from "@/components/app/EventFilters";
import { EVENT_MEDIA } from "@/components/app/event-media";
import { CATEGORY_META } from "@/components/app/category";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api-client";
import { EVENT_CATEGORIES, type EventCategory } from "@/lib/domain/rules";

function DiscoverCover({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand text-brand-foreground">
      <img
        src={EVENT_MEDIA.concert.url}
        alt={EVENT_MEDIA.concert.alt}
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <div className="event-cover-overlay absolute inset-0 -z-10" />
      <div className="mx-auto flex min-h-[250px] max-w-7xl items-center px-4 py-9 sm:px-6 sm:py-10">
        <div className="max-w-lg">
          <p className="flex items-center gap-2 text-xs font-bold uppercase text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Made for the live moments
          </p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">
            Discover live events<span className="text-accent">.</span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-brand-muted">
            From the front row to the final whistle.
            <br className="hidden sm:block" /> Find your next unforgettable experience with Overture.
          </p>
          {!signedIn && (
            <Button asChild className="mt-5 bg-accent text-accent-foreground hover:bg-accent/90">
              <Link to="/register">
                Explore events <ArrowRight />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const { ready, session } = useAuth();
  if (!ready) return <Skeleton className="h-[250px] w-full rounded-none" />;
  return (
    <>
      <DiscoverCover signedIn={!!session} />
      {session ? <Dashboard /> : <CategoryBrowse />}
    </>
  );
}

function CategoryBrowse() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase text-muted-foreground">Find your kind of live</p>
          <h2 className="mt-1 text-2xl font-extrabold">Explore by category</h2>
        </div>
        <Button variant="link" asChild>
          <Link to="/login">
            Sign in to browse events <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {EVENT_CATEGORIES.map((c) => (
          <Link
            to="/register"
            key={c}
            className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-brand text-brand-foreground"
          >
            <img
              src={EVENT_MEDIA[c].url}
              alt={EVENT_MEDIA[c].alt}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="auth-cover-overlay absolute inset-0" />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4">
              <span className="text-base font-bold sm:text-xl">{CATEGORY_META[c].label}</span>
              <ArrowUpRight className="h-5 w-5" />
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border py-6">
        <div className="flex items-center gap-3">
          <Ticket className="h-6 w-6 text-primary" />
          <div>
            <h3 className="font-bold">Your next experience is waiting.</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Discover events and keep all your bookings together.
            </p>
          </div>
        </div>
        <Button asChild>
          <Link to="/register">
            Create an account <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}

const VALID_SORTS: EventSort[] = ["soonest", "price_asc", "price_desc", "seats_desc"];

function readFilters(params: URLSearchParams): FilterValues {
  const cat = params.get("category");
  const validCat = EVENT_CATEGORIES.includes(cat as EventCategory)
    ? (cat as EventCategory)
    : undefined;
  const rawSort = params.get("sort");
  const validSort = VALID_SORTS.includes(rawSort as EventSort)
    ? (rawSort as EventSort)
    : undefined;
  const num = (k: string) => {
    const raw = params.get(k);
    if (!raw) return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  return {
    q: params.get("q") || undefined,
    venue: params.get("venue") || undefined,
    category: validCat,
    from: params.get("from") || undefined,
    to: params.get("to") || undefined,
    minPrice: num("minPrice"),
    maxPrice: num("maxPrice"),
    sort: validSort,
  };
}

function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = readFilters(searchParams);
  const { sort, ...apiFilters } = search;
  const hasFilters = Object.values(apiFilters).some((v) => v !== undefined && v !== "");

  const { data: rawData, isLoading, error } = useQuery({
    queryKey: ["events", "list", apiFilters],
    queryFn: () => (hasFilters ? api.searchEvents(apiFilters) : api.listEvents()),
  });

  const data = rawData
    ? [...rawData].sort((a, b) => {
        if (sort === "price_asc") return a.ticket_price - b.ticket_price;
        if (sort === "price_desc") return b.ticket_price - a.ticket_price;
        if (sort === "seats_desc") return b.seats_available - a.seats_available;
        return new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
      })
    : undefined;

  const onChange = (next: FilterValues) => {
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v !== undefined && v !== "") params.set(k, String(v));
    });
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-7 sm:px-6">
      <EventFilters value={search} onChange={onChange} />
      <div className="mb-5 mt-7 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl font-extrabold">
          {search.category
            ? `${CATEGORY_META[search.category].label} events`
            : hasFilters
              ? "Search results"
              : "Explore events"}
        </h2>
        <span className="text-xs text-muted-foreground">
          {data ? `${data.length} event${data.length === 1 ? "" : "s"}` : "Finding events…"}
        </span>
      </div>
      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-destructive">
          {error.message}
        </p>
      ) : isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-[430px] rounded-lg" />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      ) : (
        <div className="border-y border-border py-14 text-center">
          <CalendarX2 className="mx-auto h-9 w-9 text-muted-foreground" />
          <h3 className="mt-4 text-xl font-bold">No events match</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Try a different search or clear your filters.
          </p>
          <Button variant="outline" className="mt-5" onClick={() => onChange({})}>
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}

