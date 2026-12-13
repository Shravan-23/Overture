import type { IncomingMessage, ServerResponse } from "node:http";
import { createApp } from "../backend/dist/app.js";
import { config } from "../backend/dist/config/env.js";
import { initDatabase } from "../backend/dist/db/database.js";

let appPromise: Promise<ReturnType<typeof createApp>> | null = null;

function getApp() {
  if (!appPromise) {
    appPromise = initDatabase(config.dbPath, {
      seed: true,
      databaseUrl: process.env.DATABASE_URL,
    }).then((db) => createApp(db, { serveStatic: false }));
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp();
  return app(req as never, res as never);
}
