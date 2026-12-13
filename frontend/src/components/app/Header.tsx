import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, MapPin, Search, Shield, Ticket, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { LogoMark } from "./Logo";

const subNavCls =
  "inline-flex items-center gap-1.5 whitespace-nowrap py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary";

const activeAccountCls = ({ isActive }: { isActive: boolean }) =>
  cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary",
    isActive && "text-primary underline underline-offset-8",
  );

export function Header() {
  const { session, isAdmin, name, ready } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city !== "all") params.set("venue", city);
    navigate(`/${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (nextCity !== "all") params.set("venue", nextCity);
    navigate(`/${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      {/* Top Bar: Logo, Search, City, Auth */}
      <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" aria-label="Overture home" className="flex shrink-0 items-center gap-2">
          <LogoMark className="h-8 w-8" />
          <span className="font-display text-2xl font-extrabold text-primary">
            overture<span className="text-cat-concert">.</span>
          </span>
        </Link>

        <form onSubmit={handleSearch} className="relative hidden max-w-md flex-1 md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Global event search"
            placeholder="Search for concerts, IPL, comedy, venues…"
            className="h-10 bg-background pl-9 text-sm shadow-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1 sm:flex">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            <Select value={city} onValueChange={handleCityChange}>
              <SelectTrigger
                aria-label="Select city"
                className="h-9 w-[132px] border-none bg-transparent px-1.5 text-sm font-semibold shadow-none focus:ring-0"
              >
                <SelectValue placeholder="All Cities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                <SelectItem value="Mumbai">Mumbai</SelectItem>
                <SelectItem value="Bengaluru">Bengaluru</SelectItem>
                <SelectItem value="New Delhi">New Delhi</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!ready ? null : session ? (
            <>
              <div className="hidden text-right lg:block">
                <div className="text-sm font-bold leading-tight">{name}</div>
                <div className="text-xs text-muted-foreground">
                  {isAdmin ? "Administrator" : "Member"}
                </div>
              </div>
              <div className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-bold text-primary">
                {name.slice(0, 1).toUpperCase()}
              </div>
              <Button
                variant="ghost"
                size="icon"
                title="Sign out"
                aria-label="Sign out"
                onClick={() => {
                  api.logout();
                  toast.success("Signed out");
                  navigate("/login");
                }}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link to="/register">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* BookMyShow-style Sub-Navigation Strip */}
      <div className="border-t border-border/70 bg-secondary/45">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto px-4 sm:px-6">
          <nav aria-label="Category navigation" className="flex items-center gap-5">
            <NavLink to="/" end className={activeAccountCls}>
              Discover
            </NavLink>
            <Link to="/?category=concert" className={subNavCls}>
              Concerts
            </Link>
            <Link to="/?category=sports" className={subNavCls}>
              Sports
            </Link>
            <Link to="/?category=theatre" className={subNavCls}>
              Theatre &amp; Comedy
            </Link>
            <Link to="/?category=conference" className={subNavCls}>
              Conferences
            </Link>
            <Link to="/?view=calendar" className={subNavCls}>
              <CalendarDays className="h-3.5 w-3.5 text-primary" /> Calendar
            </Link>
          </nav>

          {session && (
            <nav aria-label="Account navigation" className="flex items-center gap-5">
              <NavLink to="/bookings" className={activeAccountCls}>
                <Ticket className="h-3.5 w-3.5" /> My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={activeAccountCls}>
                  <Shield className="h-3.5 w-3.5" /> Manage events
                </NavLink>
              )}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
