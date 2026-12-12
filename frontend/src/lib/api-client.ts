import type { AuthSession, AuthUser, BookingDto, EventDto } from "@/lib/types";
import type { SearchFilters } from "@/lib/domain/rules";

const SESSION_STORAGE_KEY = "encore_auth_session";
export const AUTH_EVENT_NAME = "encore:auth-change";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.access_token && parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

function saveSession(session: AuthSession | null): void {
  if (session) {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
  window.dispatchEvent(new Event(AUTH_EVENT_NAME));
}

async function request<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  if (auth) {
    const session = getStoredSession();
    if (session?.access_token) {
      headers.set("authorization", `Bearer ${session.access_token}`);
    }
  }

  const res = await fetch(path, { ...init, headers });
  if (res.status === 204) return undefined as T;

  const body = (await res.json().catch(() => ({}))) as {
    error?: { code: string; message: string };
  };
  if (!res.ok) {
    if (res.status === 401 && auth) {
      saveSession(null);
    }
    throw new ApiError(
      res.status,
      body.error?.code ?? "ERROR",
      body.error?.message ?? "Request failed",
    );
  }
  return body as T;
}

export const api = {
  async register(input: { name: string; email: string; password: string }) {
    const session = await request<AuthSession>(
      "/api/auth/register",
      { method: "POST", body: JSON.stringify(input) },
      false,
    );
    saveSession(session);
    return session;
  },
  async login(input: { email: string; password: string }) {
    const session = await request<AuthSession>(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify(input) },
      false,
    );
    saveSession(session);
    return session;
  },
  async loginUser(input: { email: string; password: string }) {
    const session = await request<AuthSession>(
      "/api/auth/login/user",
      { method: "POST", body: JSON.stringify(input) },
      false,
    );
    saveSession(session);
    return session;
  },
  async loginAdmin(input: { email: string; password: string }) {
    const session = await request<AuthSession>(
      "/api/auth/login/admin",
      { method: "POST", body: JSON.stringify(input) },
      false,
    );
    saveSession(session);
    return session;
  },
  logout() {
    saveSession(null);
  },
  me: () => request<AuthUser>("/api/auth/me"),
  listEvents: (all = false) =>
    request<{ events: EventDto[] }>(`/api/events${all ? "?all=true" : ""}`).then((r) => r.events),
  searchEvents: (filters: SearchFilters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== "") params.set(k, String(v));
    });
    return request<{ events: EventDto[] }>(`/api/events/search?${params.toString()}`).then(
      (r) => r.events,
    );
  },
  createEvent: (input: unknown) =>
    request<{ event: EventDto }>("/api/events", { method: "POST", body: JSON.stringify(input) }),
  updateEvent: (id: string, input: unknown) =>
    request<{ event: EventDto }>(`/api/events/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  deleteEvent: (id: string) => request<void>(`/api/events/${id}`, { method: "DELETE" }),
  book: (id: string, tickets: number) =>
    request<{ booking: BookingDto }>(`/api/events/${id}/book`, {
      method: "POST",
      body: JSON.stringify({ tickets }),
    }),
  addSeats: (id: string, seats: number) =>
    request<{ event: EventDto }>(`/api/events/${id}/add-seats`, {
      method: "POST",
      body: JSON.stringify({ seats }),
    }),
  myBookings: () => request<{ bookings: BookingDto[] }>("/api/bookings/me").then((r) => r.bookings),
  cancelBooking: (id: string) =>
    request<{ booking: BookingDto }>(`/api/bookings/${id}/cancel`, { method: "POST" }),
};

