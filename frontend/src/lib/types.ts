import type { EventCategory } from "@/lib/domain/rules";

export interface EventDto {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
  description: string;
  created_at: string;
}

export interface BookingDto {
  id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
  event: Pick<
    EventDto,
    "id" | "event_code" | "name" | "venue" | "category" | "starts_at" | "ticket_price"
  > | null;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
}

export interface AuthSession {
  access_token: string;
  user: AuthUser;
}

