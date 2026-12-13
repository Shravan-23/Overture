import { Router } from "express";
import type { DbClient } from "../db/database.js";
import { requireAuth } from "../middleware/auth.js";
import { AuthService } from "../services/authService.js";

export function createAuthRoutes(db: DbClient): Router {
  const router = Router();
  const authService = new AuthService(db);

  router.post("/register", async (req, res, next) => {
    try {
      const session = await authService.register(req.body);
      res.status(201).json(session);
    } catch (err) {
      next(err);
    }
  });

  router.post("/login", async (req, res, next) => {
    try {
      const session = await authService.login(req.body);
      res.status(200).json(session);
    } catch (err) {
      next(err);
    }
  });

  router.get("/me", requireAuth, async (req, res, next) => {
    try {
      const me = await authService.getMe(req.user!.id);
      res.status(200).json(me);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
