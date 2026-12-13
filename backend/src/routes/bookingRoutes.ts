import { Router } from "express";
import type { DbClient } from "../db/database.js";
import { requireAuth } from "../middleware/auth.js";
import { BookingService } from "../services/bookingService.js";

export function createBookingRoutes(db: DbClient): Router {
  const router = Router();
  const bookingService = new BookingService(db);

  router.use(requireAuth);

  router.get("/me", async (req, res, next) => {
    try {
      const bookings = await bookingService.listUserBookings(req.user!.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  });

  router.post("/:id/cancel", async (req, res, next) => {
    try {
      const booking = await bookingService.cancelBooking(String(req.params.id), req.user!.id);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
