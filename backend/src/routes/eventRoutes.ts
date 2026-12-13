import { Router } from "express";
import type { DbClient } from "../db/database.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { BookingService } from "../services/bookingService.js";
import { EventService } from "../services/eventService.js";

export function createEventRoutes(db: DbClient): Router {
  const router = Router();
  const eventService = new EventService(db);
  const bookingService = new BookingService(db);

  router.use(requireAuth);

  router.get("/", async (req, res, next) => {
    try {
      const includePast = req.query.all === "true" && req.user?.role === "admin";
      const events = await eventService.listEvents(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  });

  router.get("/search", async (req, res, next) => {
    try {
      const queryString = req.originalUrl.split("?")[1] ?? "";
      const params = new URLSearchParams(queryString);
      const events = await eventService.searchEvents(params);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  });

  router.post("/", requireAdmin, async (req, res, next) => {
    try {
      const event = await eventService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.put("/:id", requireAdmin, async (req, res, next) => {
    try {
      const event = await eventService.updateEvent(String(req.params.id), req.body);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:id", requireAdmin, async (req, res, next) => {
    try {
      await eventService.deleteEvent(String(req.params.id));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  router.post("/:id/book", async (req, res, next) => {
    try {
      const booking = await bookingService.bookTickets(
        String(req.params.id),
        req.user!.id,
        req.body?.tickets,
      );
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  });

  router.post("/:id/add-seats", requireAdmin, async (req, res, next) => {
    try {
      const event = await eventService.addSeats(String(req.params.id), req.body?.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
