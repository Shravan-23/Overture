import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { DomainError, mapDatabaseError } from "../domain/errors.js";
import { signAuthToken, type AuthenticatedUser } from "../middleware/auth.js";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: "admin" | "user";
}

export class AuthService {
  constructor(private readonly db: DatabaseSync) {}

  async register(body: unknown): Promise<{ access_token: string; user: AuthenticatedUser }> {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new DomainError("VALIDATION", issue?.message ?? "Invalid registration input");
    }

    const { name, email, password } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    // First registered user becomes the initial admin; all subsequent accounts are standard users.
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const countRow = this.db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
        count: number;
      };
      const role: "admin" | "user" = countRow.count === 0 ? "admin" : "user";

      this.db
        .prepare(
          "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .run(id, name, email, passwordHash, role, now);
      this.db.exec("COMMIT");

      const user: AuthenticatedUser = { id, name, email, role };
      return { access_token: signAuthToken(user), user };
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw mapDatabaseError(err);
    }
  }

  async login(
    body: unknown,
    expectedRole?: "admin" | "user",
  ): Promise<{ access_token: string; user: AuthenticatedUser }> {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new DomainError("VALIDATION", issue?.message ?? "Invalid login input");
    }

    const { email, password } = parsed.data;
    const row = this.db
      .prepare("SELECT id, name, email, password_hash, role FROM users WHERE email = ?")
      .get(email) as UserRow | undefined;

    if (!row || !(await bcrypt.compare(password, row.password_hash))) {
      throw new DomainError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    if (expectedRole && row.role !== expectedRole) {
      const message =
        expectedRole === "admin"
          ? "Administrator access required. Please use the Member sign in."
          : "This is the Member sign in. Please use the Admin login portal.";
      throw new DomainError("FORBIDDEN", message, 403);
    }

    const user: AuthenticatedUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    };
    return { access_token: signAuthToken(user), user };
  }

  getMe(userId: string): AuthenticatedUser {
    const row = this.db
      .prepare("SELECT id, name, email, role FROM users WHERE id = ?")
      .get(userId) as Omit<UserRow, "password_hash"> | undefined;

    if (!row) {
      throw new DomainError("NOT_FOUND", "User not found.", 404);
    }
    return row;
  }
}

