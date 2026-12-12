import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Lock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

/** Client-side gate for pages; the API itself enforces auth on every request. */
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { ready, session, me, isAdmin } = useAuth();
  if (!ready || (session && admin && !me)) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!session || (admin && !isAdmin)) {
    return (
      <div className="mx-auto grid min-h-[50vh] max-w-md place-items-center text-center">
        <div>
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <h2 className="text-2xl font-bold">{session ? "Admins only" : "Sign in to continue"}</h2>
          <p className="mt-2 text-muted-foreground">
            {session
              ? "This area is reserved for event administrators."
              : "You need an account to see this page."}
          </p>
          {!session && (
            <Button asChild className="mt-6 rounded-full">
              <Link to={admin ? "/admin/login" : "/login"}>
                {admin ? "Admin sign in" : "Sign in"}
              </Link>
            </Button>
          )}
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

