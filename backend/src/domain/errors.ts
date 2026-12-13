export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 400,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export function mapDatabaseError(err: unknown): DomainError {
  const pgErr = err as { code?: string; constraint?: string; message?: string };
  const message = pgErr?.message ?? String(err);
  const constraint = pgErr?.constraint ?? "";

  if (
    message.includes("UNIQUE constraint failed: events.event_code") ||
    (pgErr?.code === "23505" && constraint.includes("event_code"))
  ) {
    return new DomainError("DUPLICATE_EVENT_CODE", "An event with this code already exists.", 409);
  }
  if (
    message.includes("UNIQUE constraint failed: users.email") ||
    (pgErr?.code === "23505" && constraint.includes("email"))
  ) {
    return new DomainError("EMAIL_EXISTS", "An account with this email already exists.", 409);
  }
  return new DomainError("DATABASE_ERROR", "A database error occurred.", 500);
}
