import { Link } from "react-router-dom";
import { CalendarCheck, Headphones, QrCode, ShieldCheck } from "lucide-react";
import { LogoMark } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-brand text-brand-foreground">
      {/* BookMyShow-style trust & support strip */}
      <div className="border-b border-brand-foreground/10 bg-black/15">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-6 sm:grid-cols-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Headphones className="h-6 w-6 shrink-0 text-accent" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-brand-foreground">
                24/7 Booking Support
              </div>
              <div className="text-xs text-brand-muted">
                Instant confirmation & hassle-free cancellations
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <QrCode className="h-6 w-6 shrink-0 text-accent" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-brand-foreground">
                Digital QR Entry Pass
              </div>
              <div className="text-xs text-brand-muted">
                Printable passes & 1-click Google Calendar sync
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 shrink-0 text-accent" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-brand-foreground">
                Verified Seat Inventory
              </div>
              <div className="text-xs text-brand-muted">
                Atomic database locking prevents overselling
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-column directory links */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-accent">
              Events by Category
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-brand-muted">
              <li>
                <Link to="/?category=concert" className="hover:text-brand-foreground">
                  Live Concerts & Festivals
                </Link>
              </li>
              <li>
                <Link to="/?category=sports" className="hover:text-brand-foreground">
                  Cricket & Marathons
                </Link>
              </li>
              <li>
                <Link to="/?category=theatre" className="hover:text-brand-foreground">
                  Theatre & Stand-Up Comedy
                </Link>
              </li>
              <li>
                <Link to="/?category=conference" className="hover:text-brand-foreground">
                  Tech & AI Conferences
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-accent">
              Popular Cities
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-brand-muted">
              <li>
                <Link to="/?venue=Mumbai" className="hover:text-brand-foreground">
                  Events in Mumbai
                </Link>
              </li>
              <li>
                <Link to="/?venue=Bengaluru" className="hover:text-brand-foreground">
                  Events in Bengaluru
                </Link>
              </li>
              <li>
                <Link to="/?venue=New+Delhi" className="hover:text-brand-foreground">
                  Events in New Delhi
                </Link>
              </li>
              <li>
                <Link to="/?view=calendar" className="hover:text-brand-foreground">
                  Event Calendar View
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-accent">
              Your Account
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-brand-muted">
              <li>
                <Link to="/" className="hover:text-brand-foreground">
                  Discover Shows
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="hover:text-brand-foreground">
                  My Bookings & Passes
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-brand-foreground">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-foreground">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-accent">
              Platform Guarantee
            </h3>
            <p className="mt-3 text-sm leading-6 text-brand-muted">
              Overture is India&apos;s curated live-event ticketing platform for concerts, sports,
              theatre, and developer summits.
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-foreground">
              <CalendarCheck className="h-4 w-4 text-accent" />
              Instant Seat Confirmation
            </div>
          </div>
        </div>

        {/* Centered logo divider */}
        <div className="mt-10 flex items-center gap-4">
          <div className="h-px flex-1 bg-brand-foreground/15" />
          <Link to="/" className="flex items-center gap-2">
            <LogoMark className="h-7 w-7" />
            <span className="font-display text-xl font-extrabold text-brand-foreground">
              overture<span className="text-accent">.</span>
            </span>
          </Link>
          <div className="h-px flex-1 bg-brand-foreground/15" />
        </div>

        <p className="mt-5 text-center text-[11px] text-brand-muted">
          Copyright {new Date().getFullYear()} © Overture Entertainment Pvt. Ltd. All Rights
          Reserved.
        </p>
      </div>
    </footer>
  );
}
