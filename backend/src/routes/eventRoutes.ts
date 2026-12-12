import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { BookingService } from "../services/bookingService.js";
import { EventService } from "../services/eventService.js";

export function createEventRoutes(db: DatabaseSync): Router {
  const router = Router();
  const eventService = new EventService(db);
  const bookingService = new BookingService(db);

  router.use(requireAuth);

  router.get("/", (req, res) => {
    const includePast = req.query.all === "true" && req.user?.role === "admin";
    const events = eventService.listEvents(includePast);
    res.status(200).json({ events });
  });

  router.get("/search", (req, res) => {
    const queryString = req.originalUrl.split("?")[1] ?? "";
    const params = new URLSearchParams(queryString);
    const events = eventService.searchEvents(params);
    res.status(200).json({ events });
  });

  router.post("/", requireAdmin, (req, res) => {
    const event = eventService.createEvent(req.body);
    res.status(201).json({ event });
  });

  router.put("/:id", requireAdmin, (req, res) => {
    const event = eventService.updateEvent(String(req.params.id), req.body);
    res.status(200).json({ event });
  });

  router.delete("/:id", requireAdmin, (req, res) => {
    eventService.deleteEvent(String(req.params.id));
    res.status(204).send();
  });

  router.post("/:id/book", (req, res) => {
    const booking = bookingService.bookTickets(
      String(req.params.id),
      req.user!.id,
      req.body?.tickets,
    );
    res.status(201).json({ booking });
  });

  router.post("/:id/add-seats", requireAdmin, (req, res) => {
    const event = eventService.addSeats(String(req.params.id), req.body?.seats);
    res.status(200).json({ event });
  });

  return router;
}

