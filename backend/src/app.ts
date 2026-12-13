import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import type { DbClient } from "./db/database.js";
import { config } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { createAuthRoutes } from "./routes/authRoutes.js";
import { createBookingRoutes } from "./routes/bookingRoutes.js";
import { createEventRoutes } from "./routes/eventRoutes.js";

export function createApp(db: DbClient, options: { serveStatic?: boolean } = { serveStatic: true }) {
  const app = express();

  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRoutes(db));
  app.use("/api/events", createEventRoutes(db));
  app.use("/api/bookings", createBookingRoutes(db));

  if (options.serveStatic !== false) {
    const frontendDist = path.resolve(process.cwd(), "../frontend/dist");
    if (fs.existsSync(frontendDist)) {
      app.use(express.static(frontendDist));
      app.get(/^(?!\/api).*/, (_req, res) => {
        res.sendFile(path.join(frontendDist, "index.html"));
      });
    }
  }

  app.use(errorHandler);
  return app;
}
