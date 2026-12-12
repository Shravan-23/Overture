import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Shield, Ticket, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { LogoMark } from "./Logo";

const navCls = ({ isActive }: { isActive: boolean }) =>
  cn(
    "inline-flex h-10 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary",
    isActive && "border-primary text-primary",
  );

export function Header() {
  const { session, isAdmin, name, ready } = useAuth();
  const navigate = useNavigate();
  const links = (
    <>
      <NavLink to="/" end className={navCls}>
        <CalendarDays className="h-4 w-4" />
        Discover
      </NavLink>
      <NavLink to="/bookings" className={navCls}>
        <Ticket className="h-4 w-4" />
        My Bookings
      </NavLink>
      {isAdmin && (
        <NavLink to="/admin" className={navCls}>
          <Shield className="h-4 w-4" />
          Manage events
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link to="/" aria-label="Encore home" className="flex shrink-0 items-center gap-2">
          <LogoMark className="h-8 w-8" />
          <span className="font-display text-2xl font-extrabold text-primary">
            encore<span className="text-cat-concert">.</span>
          </span>
        </Link>
        {session && (
          <nav aria-label="Main navigation" className="hidden items-center gap-2 md:flex">
            {links}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {!ready ? null : session ? (
            <>
              <div className="hidden text-right lg:block">
                <div className="text-sm font-semibold">{name}</div>
                <div className="text-xs text-muted-foreground">
                  {isAdmin ? "Administrator" : "Member"}
                </div>
              </div>
              <div className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-sm font-bold text-primary">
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
                <LogOut />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild className="hidden sm:inline-flex">
                <Link to="/admin/login">
                  <Shield className="h-4 w-4" /> Admin
                </Link>
              </Button>
              <Button variant="ghost" asChild>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
      {session && (
        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-border px-2 md:hidden"
        >
          {links}
        </nav>
      )}
    </header>
  );
}

