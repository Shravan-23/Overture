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
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes("UNIQUE constraint failed: events.event_code")) {
    return new DomainError("DUPLICATE_EVENT_CODE", "An event with this code already exists.", 409);
  }
  if (message.includes("UNIQUE constraint failed: users.email")) {
    return new DomainError("EMAIL_EXISTS", "An account with this email already exists.", 409);
  }
  return new DomainError("DATABASE_ERROR", "A database error occurred.", 500);
}

