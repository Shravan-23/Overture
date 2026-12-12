import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AUTH_EVENT_NAME, api, getStoredSession } from "@/lib/api-client";
import type { AuthSession, AuthUser } from "@/lib/types";

interface AuthState {
  ready: boolean;
  session: AuthSession | null;
  me: AuthUser | undefined;
  isAdmin: boolean;
  name: string;
}

const AuthContext = createContext<AuthState>({
  ready: false,
  session: null,
  me: undefined,
  isAdmin: false,
  name: "",
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());
  const [ready, setReady] = useState(true);
  const qc = useQueryClient();

  useEffect(() => {
    const sync = () => {
      const next = getStoredSession();
      setSession(next);
      setReady(true);
      if (!next) qc.clear();
    };
    window.addEventListener(AUTH_EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, [qc]);

  const { data: me } = useQuery({
    queryKey: ["me", session?.user.id],
    queryFn: api.me,
    enabled: !!session,
    staleTime: 60_000,
  });

  const activeUser = me ?? session?.user;
  const name = activeUser?.name || (activeUser?.email?.split("@")[0] ?? "");

  return (
    <AuthContext.Provider
      value={{
        ready,
        session,
        me: activeUser,
        isAdmin: activeUser?.role === "admin",
        name,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

