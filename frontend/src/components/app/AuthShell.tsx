import type { ReactNode } from "react";
import { Ticket } from "lucide-react";
import { EVENT_MEDIA } from "./event-media";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-155px)] max-w-7xl lg:grid-cols-2">
      <div className="relative hidden min-h-[640px] overflow-hidden bg-brand lg:block">
        <img src={EVENT_MEDIA.concert.url} alt={EVENT_MEDIA.concert.alt} className="absolute inset-0 h-full w-full object-cover" />
        <div className="auth-cover-overlay absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-brand-foreground">
          <Ticket className="mb-6 h-9 w-9 text-accent" />
          <p className="text-sm font-semibold text-brand-muted">EXPERIENCE IT LIVE</p>
          <h2 className="mt-4 max-w-md text-4xl font-extrabold leading-tight">Great nights start<br />with a ticket.</h2>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-brand-muted">Your favourite music. The big match. A new perspective. Find your next moment with Overture.</p>
          <div className="mt-10 border-t border-brand-foreground/20 pt-5 text-sm text-brand-muted">Concerts · Conferences · Sports · Theatre</div>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <p className="mb-8 text-sm font-extrabold text-primary">overture<span className="text-cat-concert">.</span></p>
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
