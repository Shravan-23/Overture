import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { DomainError } from "../domain/errors.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "user";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface TokenPayload {
  sub: string;
  email: string;
  name: string;
  role: "admin" | "user";
}

export function signAuthToken(user: AuthenticatedUser): string {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"] },
  );
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new DomainError("UNAUTHORIZED", "Authentication required.", 401);
  }
  const token = header.slice("Bearer ".length).trim();
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as TokenPayload;
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
    };
    next();
  } catch {
    throw new DomainError("UNAUTHORIZED", "Invalid or expired token.", 401);
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    throw new DomainError("UNAUTHORIZED", "Authentication required.", 401);
  }
  if (req.user.role !== "admin") {
    throw new DomainError("FORBIDDEN", "Administrator access required.", 403);
  }
  next();
}

