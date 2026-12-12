import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { requireAuth } from "../middleware/auth.js";
import { AuthService } from "../services/authService.js";

export function createAuthRoutes(db: DatabaseSync): Router {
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

  router.post("/login/user", async (req, res, next) => {
    try {
      const session = await authService.login(req.body, "user");
      res.status(200).json(session);
    } catch (err) {
      next(err);
    }
  });

  router.post("/login/admin", async (req, res, next) => {
    try {
      const session = await authService.login(req.body, "admin");
      res.status(200).json(session);
    } catch (err) {
      next(err);
    }
  });

  router.get("/me", requireAuth, (req, res, next) => {
    try {
      const me = authService.getMe(req.user!.id);
      res.status(200).json(me);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

