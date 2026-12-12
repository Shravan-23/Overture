import { describe, expect, it } from "vitest";
import { getEventMedia, EVENT_MEDIA } from "@/components/app/event-media";

describe("event media resolution", () => {
  it("provides local category media assets", () => {
    expect(EVENT_MEDIA.concert.url).toBe("/images/concert.jpg");
    expect(EVENT_MEDIA.conference.url).toBe("/images/conference.jpg");
    expect(EVENT_MEDIA.sports.url).toBe("/images/sports.jpg");
    expect(EVENT_MEDIA.theatre.url).toBe("/images/theatre-stage.jpg");
  });

  it("resolves known event codes to their editorial photo", () => {
    const media = getEventMedia({
      id: "ab0eca24-129a-43dc-9d0d-579bc3d05717",
      event_code: "CNC-NEON-01",
      name: "Neon Horizon Live Tour",
    });
    expect(media.url).toBe("/images/concert.jpg");
  });

  it("generates deterministic SVG artwork for newly created events", () => {
    const media = getEventMedia({
      id: "new-id",
      event_code: "CNC-NEW-99",
      name: "Acoustic Night",
    });
    expect(media.url.startsWith("data:image/svg+xml,")).toBe(true);
    expect(media.alt).toContain("Acoustic Night");
  });
});

