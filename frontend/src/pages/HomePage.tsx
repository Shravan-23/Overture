import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EventCard } from "@/components/app/EventCard";
import { EventCalendarView } from "@/components/app/EventCalendarView";
import { EventFilters, type EventSort, type FilterValues } from "@/components/app/EventFilters";
import { BookDialog } from "@/components/app/BookDialog";
import { EventDetailDialog } from "@/components/app/EventDetailDialog";
import { EVENT_MEDIA, getEventMedia } from "@/components/app/event-media";
import { CATEGORY_META } from "@/components/app/category";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api-client";
import { canBook, EVENT_CATEGORIES, type EventCategory } from "@/lib/domain/rules";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EventDto } from "@/lib/types";

const QUICK_CITIES = ["Mumbai", "Bengaluru", "New Delhi"] as const;

const HERO_SLIDES = [
  {
    badge: "INDIA'S BIGGEST MUSIC FESTIVAL",
    title: "Lollapalooza India 2027",
    subtitle: "Mahalaxmi Race Course, Mumbai · 23 Jan 2027",
    description:
      "Two days of global headliners, indie artists, and massive open-air stage productions.",
    price: "₹6,999",
    image: "/images/neon.jpg",
    ctaLink: "/?category=concert",
  },
  {
    badge: "VALENTINE'S STADIUM SPECIAL",
    title: "Arijit Singh Live in Concert",
    subtitle: "DY Patil Stadium, Navi Mumbai · 14 Feb 2027",
    description:
      "Experience Arijit Singh live under the stars with a 40-piece symphony orchestra.",
    price: "₹4,999",
    image: "/images/arijit.jpg",
    ctaLink: "/?category=concert",
  },
  {
    badge: "SEASON 20 OPENER",
    title: "IPL 2027: RCB vs MI",
    subtitle: "M. Chinnaswamy Stadium, Bengaluru · 10 Mar 2027",
    description:
      "High-voltage T20 clash under Bengaluru floodlights with full hospitality stands.",
    price: "₹3,500",
    image: "/images/sports.jpg",
    ctaLink: "/?category=sports",
  },
];

const LANDING_HIGHLIGHTS = [
  {
    code: "CNC-LOLLA-27",
    title: "Lollapalooza India 2027",
    category: "concert" as EventCategory,
    date: "23 Jan 2027",
    city: "Mahalaxmi Race Course, Mumbai",
    price: "₹6,999",
    image: "/images/neon.jpg",
  },
  {
    code: "CNC-ARIJIT-27",
    title: "Arijit Singh Live in Concert",
    category: "concert" as EventCategory,
    date: "14 Feb 2027",
    city: "DY Patil Stadium, Navi Mumbai",
    price: "₹4,999",
    image: "/images/arijit.jpg",
  },
  {
    code: "CNC-FOO-27",
    title: "Foo Fighters India Tour 2027",
    category: "concert" as EventCategory,
    date: "31 Jan 2027",
    city: "Jio World Garden, Mumbai",
    price: "₹5,499",
    image: "/images/concert.jpg",
  },
  {
    code: "SPT-MAR-27",
    title: "Tata Mumbai Half Marathon 2027",
    category: "sports" as EventCategory,
    date: "17 Jan 2027",
    city: "Worli Sea Link Promenade, Mumbai",
    price: "₹1,200",
    image: "/images/marathon.jpg",
  },
  {
    code: "THR-SAMAY-27",
    title: "Samay Raina: Unfiltered Live",
    category: "theatre" as EventCategory,
    date: "20 Feb 2027",
    city: "IG Indoor Stadium, New Delhi",
    price: "₹1,499",
    image: "/images/standup.jpg",
  },
  {
    code: "THR-NMACC-27",
    title: "Mere Krishn: The Grand Musical",
    category: "theatre" as EventCategory,
    date: "05 Mar 2027",
    city: "NMACC The Grand Theatre, Mumbai",
    price: "₹2,200",
    image: "/images/theatre-stage.jpg",
  },
  {
    code: "SPT-IPL-27",
    title: "IPL 2027: RCB vs MI Opener",
    category: "sports" as EventCategory,
    date: "10 Mar 2027",
    city: "M. Chinnaswamy Stadium, Bengaluru",
    price: "₹3,500",
    image: "/images/sports.jpg",
  },
  {
    code: "CNF-MLDS-27",
    title: "ML Developers Summit 2027",
    category: "conference" as EventCategory,
    date: "16 Mar 2027",
    city: "NIMHANS Convention Centre, Bengaluru",
    price: "₹3,499",
    image: "/images/conference.jpg",
  },
  {
    code: "THR-ZAKIR-27",
    title: "Zakir Khan: Tathastu Live",
    category: "theatre" as EventCategory,
    date: "20 Mar 2027",
    city: "Siri Fort Auditorium, New Delhi",
    price: "₹1,799",
    image: "/images/zakir.jpg",
  },
  {
    code: "SPT-IND-27",
    title: "India vs Australia T20I Clash",
    category: "sports" as EventCategory,
    date: "04 Apr 2027",
    city: "Wankhede Stadium, Mumbai",
    price: "₹2,999",
    image: "/images/wankhede.jpg",
  },
  {
    code: "CNF-GIDS-27",
    title: "Great International Developer Summit",
    category: "conference" as EventCategory,
    date: "27 Apr 2027",
    city: "J.N. Tata Auditorium, Bengaluru",
    price: "₹4,499",
    image: "/images/workshop.jpg",
  },
  {
    code: "CNF-KUBE-27",
    title: "KubeCon + CloudNativeCon India",
    category: "conference" as EventCategory,
    date: "14 May 2027",
    city: "BIEC Exhibition Centre, Bengaluru",
    price: "₹5,999",
    image: "/images/kubecon.jpg",
  },
];

const PREMIERE_PICKS = [
  LANDING_HIGHLIGHTS[1],
  LANDING_HIGHLIGHTS[4],
  LANDING_HIGHLIGHTS[8],
  LANDING_HIGHLIGHTS[9],
];

function HeroCarousel({ signedIn }: { signedIn: boolean }) {
  const [index, setIndex] = useState(0);
  const slide = HERO_SLIDES[index];
  const step = (delta: number) =>
    setIndex((prev) => (prev + delta + HERO_SLIDES.length) % HERO_SLIDES.length);

  return (
    <section className="relative isolate overflow-hidden bg-brand text-brand-foreground">
      <img
        src={slide.image}
        alt={slide.title}
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center transition-all duration-500"
      />
      <div className="event-cover-overlay absolute inset-0 -z-10" />
      <div className="mx-auto flex min-h-[290px] max-w-7xl items-center justify-between gap-4 px-4 py-10 sm:px-6">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-black/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            <Sparkles className="h-3 w-3" /> {slide.badge}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-5xl">
            {slide.title}
            <span className="text-accent">.</span>
          </h1>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-accent">
            {slide.subtitle}
          </p>
          <p className="mt-2 max-w-md text-sm leading-6 text-brand-muted">{slide.description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!signedIn ? (
              <>
                <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
                  <Link to="/login">
                    Book from {slide.price} <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="border-brand-foreground/25 bg-transparent text-brand-foreground hover:bg-brand-foreground/10"
                >
                  <Link to="/register">Create account</Link>
                </Button>
              </>
            ) : (
              <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
                <Link to={slide.ctaLink}>
                  Explore category <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Previous highlight"
            onClick={() => step(-1)}
            className="h-10 w-10 rounded-full border-brand-foreground/25 bg-black/30 text-brand-foreground hover:bg-black/50"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Next highlight"
            onClick={() => step(1)}
            className="h-10 w-10 rounded-full border-brand-foreground/25 bg-black/30 text-brand-foreground hover:bg-black/50"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 pb-4 sm:px-6">
        {HERO_SLIDES.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-label={`Show ${s.title}`}
            onClick={() => setIndex(i)}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === index ? "w-8 bg-accent" : "w-2.5 bg-brand-foreground/35",
            )}
          />
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const { ready, session } = useAuth();
  if (!ready) return <Skeleton className="h-[290px] w-full rounded-none" />;
  return (
    <>
      <HeroCarousel signedIn={!!session} />
      {session ? <Dashboard /> : <CategoryBrowse />}
    </>
  );
}

function CategoryBrowse() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCat = searchParams.get("category");
  const selectedCat: EventCategory | "all" = EVENT_CATEGORIES.includes(rawCat as EventCategory)
    ? (rawCat as EventCategory)
    : "all";
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const venue = searchParams.get("venue")?.trim().toLowerCase() ?? "";

  const visibleHighlights = LANDING_HIGHLIGHTS.filter((item) => {
    if (selectedCat !== "all" && item.category !== selectedCat) return false;
    if (venue && !item.city.toLowerCase().includes(venue)) return false;
    if (
      q &&
      !item.title.toLowerCase().includes(q) &&
      !item.city.toLowerCase().includes(q) &&
      !item.code.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const setCat = (cat: EventCategory | "all") => {
    const params = new URLSearchParams(searchParams);
    if (cat === "all") params.delete("category");
    else params.set("category", cat);
    setSearchParams(params, { replace: true });
  };

  return (
    <div>
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
        <section id="events">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase text-primary">Recommended for you</p>
              <h2 className="mt-1 text-2xl font-extrabold">All upcoming live events</h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={selectedCat === "all" ? "default" : "outline"}
                onClick={() => setCat("all")}
              >
                All ({LANDING_HIGHLIGHTS.length})
              </Button>
              {EVENT_CATEGORIES.map((c) => (
                <Button
                  key={c}
                  type="button"
                  size="sm"
                  variant={selectedCat === c ? "default" : "outline"}
                  onClick={() => setCat(c)}
                >
                  {CATEGORY_META[c].label}
                </Button>
              ))}
            </div>
          </div>

          {visibleHighlights.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card py-12 text-center">
              <CalendarX2 className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-3 font-bold">No matching shows found</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}
              >
                Reset filters
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {visibleHighlights.map((item) => {
                const meta = CATEGORY_META[item.category];
                return (
                  <Link
                    key={item.code}
                    to="/login"
                    className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-glow"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-brand">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pb-2.5 pt-6 text-[11px] font-semibold text-white">
                        {item.date}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("text-[11px] font-bold uppercase", meta.text)}>
                          {meta.label}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {item.code}
                        </span>
                      </div>
                      <h3 className="mt-1 line-clamp-1 font-extrabold group-hover:text-primary">
                        {item.title}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.city}</span>
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
                        <span className="font-extrabold">{item.price}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                          Book tickets <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase text-muted-foreground">
                The best of live entertainment
              </p>
              <h2 className="mt-1 text-2xl font-extrabold">Explore by category</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {EVENT_CATEGORIES.map((c) => (
              <Link
                to={`/?category=${c}`}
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
        </section>
      </div>

      {/* BookMyShow-style Dark Editorial Spotlight Band */}
      <section className="bg-brand py-12 text-brand-foreground">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
                <Sparkles className="h-3.5 w-3.5" /> Overture Premiere
              </p>
              <h2 className="mt-1 text-2xl font-extrabold">Headliners &amp; Stadium Specials</h2>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link to="/login">
                Sign in to reserve <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PREMIERE_PICKS.map((item) => (
              <Link
                key={item.code}
                to="/login"
                className="group overflow-hidden rounded-lg border border-brand-foreground/15 bg-black/20 transition-colors hover:border-accent/60"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <div className="text-[11px] font-bold uppercase text-accent">{item.date}</div>
                  <h3 className="mt-1 truncate font-bold text-brand-foreground">{item.title}</h3>
                  <p className="mt-1 truncate text-xs text-brand-muted">{item.city}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
        <section className="grid gap-6 rounded-xl border border-border bg-card p-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <h3 className="text-sm font-bold">Instant QR Ticket Pass</h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Every confirmed booking generates a digital pass with a unique entry reference.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <h3 className="text-sm font-bold">Atomic Seat Protection</h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Database transactions guarantee zero overselling and instant seat release on cancel.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CalendarPlus className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <h3 className="text-sm font-bold">Google Calendar Sync</h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Add any confirmed show directly to your Google Calendar in a single click.
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <div className="flex items-center gap-3">
            <Ticket className="h-6 w-6 text-primary" />
            <div>
              <h3 className="font-bold">Your next experience is waiting.</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Create an account in seconds to browse live seat availability and book.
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
    </div>
  );
}

function FeaturedSpotlight({ event }: { event: EventDto }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const media = getEventMedia(event);
  const meta = CATEGORY_META[event.category];
  const bookable = canBook(event);

  return (
    <div className="mb-7 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="grid md:grid-cols-[1.2fr_1fr]">
        <div className="relative aspect-[16/9] md:aspect-auto md:min-h-[240px]">
          <img src={media.url} alt={media.alt} className="h-full w-full object-cover" />
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-brand/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            <Sparkles className="h-3 w-3" /> Spotlight Event
          </span>
        </div>
        <div className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className={cn("text-xs font-bold uppercase", meta.text)}>{meta.label}</span>
              <span className="font-mono text-xs text-muted-foreground">{event.event_code}</span>
            </div>
            <h2 className="mt-2 text-2xl font-extrabold leading-tight">{event.name}</h2>
            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{event.description}</p>
            <div className="mt-4 space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-primary" /> {event.venue}
              </div>
              <div>
                {formatDate(event.starts_at)} · {formatTime(event.starts_at)} ·{" "}
                <span className="font-semibold text-foreground">
                  {event.seats_available} seats left
                </span>
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div>
              <span className="text-xs text-muted-foreground">Starting at </span>
              <span className="font-display text-xl font-extrabold">
                {formatPrice(event.ticket_price)}
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setDetailOpen(true)}>
                Details
              </Button>
              <Button size="sm" disabled={!bookable} onClick={() => setBookOpen(true)}>
                Book tickets <ArrowUpRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
      <EventDetailDialog
        event={event}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onBook={() => setBookOpen(true)}
      />
      {bookable && <BookDialog event={event} open={bookOpen} onOpenChange={setBookOpen} />}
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
  const viewMode = searchParams.get("view") === "calendar" ? "calendar" : "grid";
  const search = readFilters(searchParams);
  const { sort, ...apiFilters } = search;
  const hasFilters = Object.values(apiFilters).some((v) => v !== undefined && v !== "");

  const {
    data: rawData,
    isLoading,
    error,
  } = useQuery({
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

  const setViewMode = (nextView: "grid" | "calendar") => {
    const params = new URLSearchParams(searchParams);
    if (nextView === "calendar") params.set("view", "calendar");
    else params.delete("view");
    setSearchParams(params, { replace: true });
  };

  const onChange = (next: FilterValues) => {
    const params = new URLSearchParams();
    if (viewMode === "calendar") params.set("view", "calendar");
    Object.entries(next).forEach(([k, v]) => {
      if (v !== undefined && v !== "") params.set(k, String(v));
    });
    setSearchParams(params, { replace: true });
  };

  const spotlight = !hasFilters && data && data.length > 0 ? data[0] : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-7 sm:px-6">
      {spotlight && <FeaturedSpotlight event={spotlight} />}
      <EventFilters value={search} onChange={onChange} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Cities:</span>
          <Button
            type="button"
            size="sm"
            variant={!search.venue ? "secondary" : "ghost"}
            className="h-7 rounded-full px-3 text-xs"
            onClick={() => onChange({ ...search, venue: undefined })}
          >
            All cities
          </Button>
          {QUICK_CITIES.map((city) => {
            const active = search.venue?.toLowerCase() === city.toLowerCase();
            return (
              <Button
                key={city}
                type="button"
                size="sm"
                variant={active ? "secondary" : "ghost"}
                className="h-7 rounded-full px-3 text-xs"
                onClick={() => onChange({ ...search, venue: active ? undefined : city })}
              >
                <MapPin className="h-3 w-3" /> {city}
              </Button>
            );
          })}
        </div>
        <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
          <Button
            type="button"
            size="sm"
            variant={viewMode === "grid" ? "default" : "ghost"}
            className="h-7 px-2.5 text-xs"
            onClick={() => setViewMode("grid")}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Grid
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewMode === "calendar" ? "default" : "ghost"}
            className="h-7 px-2.5 text-xs"
            onClick={() => setViewMode("calendar")}
          >
            <CalendarDays className="h-3.5 w-3.5" /> Calendar
          </Button>
        </div>
      </div>

      <div className="mb-5 mt-6 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl font-extrabold">
          {search.category
            ? `${CATEGORY_META[search.category].label} events`
            : hasFilters
              ? "Search results"
              : "All upcoming events"}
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
        viewMode === "calendar" ? (
          <EventCalendarView events={data} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {data.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        )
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
