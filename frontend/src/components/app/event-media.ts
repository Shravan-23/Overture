import type { EventCategory } from "@/lib/domain/rules";

export interface EventMedia {
  url: string;
  alt: string;
}

export const EVENT_MEDIA: Record<EventCategory, EventMedia> = {
  concert: { url: "/images/concert.jpg", alt: "Concert crowd beneath stage lights" },
  conference: { url: "/images/conference.jpg", alt: "Audience at a professional conference" },
  sports: { url: "/images/sports.jpg", alt: "Floodlit stadium at dusk" },
  theatre: { url: "/images/theatre-stage.jpg", alt: "Performers on a theatre stage" },
};

export const EVENT_PHOTOS: Record<string, EventMedia> = {
  "THR-SAMAY-27": { url: "/images/standup.jpg", alt: "Stand-up comedy stage under spotlights" },
  "THR-ZAKIR-27": { url: "/images/zakir.jpg", alt: "Zakir Khan performing live on stage" },
  "THR-NMACC-27": { url: "/images/theatre-stage.jpg", alt: "Grand theatre musical performance" },
  "CNC-LOLLA-27": { url: "/images/neon.jpg", alt: "Lollapalooza stadium festival crowd under concert lights" },
  "CNC-ARIJIT-27": { url: "/images/arijit.jpg", alt: "Arijit Singh performing live in concert" },
  "CNC-FOO-27": { url: "/images/concert.jpg", alt: "Live rock arena concert under stage lights" },
  "SPT-IPL-27": { url: "/images/sports.jpg", alt: "Floodlit Chinnaswamy Stadium IPL night match" },
  "SPT-IND-27": { url: "/images/wankhede.jpg", alt: "Wankhede Stadium Mumbai night cricket match" },
  "SPT-MAR-27": { url: "/images/marathon.jpg", alt: "Runners at Tata Mumbai Marathon" },
  "CNF-MLDS-27": { url: "/images/conference.jpg", alt: "Developers at MLDS AI conference" },
  "CNF-GIDS-27": { url: "/images/workshop.jpg", alt: "Engineers collaborating at developer summit" },
  "CNF-KUBE-27": { url: "/images/kubecon.jpg", alt: "KubeCon + CloudNativeCon keynote stage" },
};

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

export function getEventMedia(event: {
  id: string;
  event_code: string;
  name: string;
  category?: EventCategory;
}): EventMedia {
  const photo = EVENT_PHOTOS[event.event_code];
  if (photo) return photo;

  const title = escapeXml(event.event_code);
  const identityText = escapeXml(event.name);
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><rect width="960" height="540" fill="#132a2c"/><path d="M0 90h960M0 450h960M90 0v540M870 0v540" stroke="#d4af37" opacity=".2"/><text x="90" y="190" fill="#d4af37" font-family="sans-serif" font-size="24">OVERTURE · LIVE EVENTS</text><text x="90" y="290" fill="#ffffff" font-family="sans-serif" font-weight="bold" font-size="48">${title}</text><text x="90" y="360" fill="#9fb8b6" font-family="sans-serif" font-size="22">${identityText}</text></svg>`;
  return {
    url: `data:image/svg+xml,${encodeURIComponent(artwork)}`,
    alt: `Event artwork for ${event.name}`,
  };
}

