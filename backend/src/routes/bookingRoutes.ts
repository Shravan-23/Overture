import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { requireAuth } from "../middleware/auth.js";
import { BookingService } from "../services/bookingService.js";

export function createBookingRoutes(db: DatabaseSync): Router {
  const router = Router();
  const bookingService = new BookingService(db);

  router.use(requireAuth);

  router.get("/me", (req, res) => {
    const bookings = bookingService.listUserBookings(req.user!.id);
    res.status(200).json({ bookings });
  });

  router.post("/:id/cancel", (req, res) => {
    const booking = bookingService.cancelBooking(String(req.params.id), req.user!.id);
    res.status(200).json({ booking });
  });

  return router;
}

