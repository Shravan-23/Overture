import { Music2, Presentation, Trophy, Drama, type LucideIcon } from "lucide-react";
import type { EventCategory } from "@/lib/domain/rules";

export const CATEGORY_META: Record<EventCategory, { label: string; icon: LucideIcon; text: string; bg: string; ring: string }> = {
  concert: { label: "Concert", icon: Music2, text: "text-cat-concert", bg: "bg-cat-concert/15", ring: "ring-cat-concert/30" },
  conference: { label: "Conference", icon: Presentation, text: "text-cat-conference", bg: "bg-cat-conference/15", ring: "ring-cat-conference/30" },
  sports: { label: "Sports", icon: Trophy, text: "text-cat-sports", bg: "bg-cat-sports/15", ring: "ring-cat-sports/30" },
  theatre: { label: "Theatre", icon: Drama, text: "text-cat-theatre", bg: "bg-cat-theatre/15", ring: "ring-cat-theatre/30" },
};
