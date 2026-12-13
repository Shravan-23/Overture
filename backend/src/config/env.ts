import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || "overture-dev-jwt-secret-change-in-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  databaseUrl: process.env.DATABASE_URL || "",
  dbPath: path.resolve(process.cwd(), process.env.DB_PATH || "./data/overture.db"),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  admin: {
    name: process.env.ADMIN_NAME || "Overture Administrator",
    email: (process.env.ADMIN_EMAIL || "admin@overture.events").toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "Admin@1234",
  },
};
