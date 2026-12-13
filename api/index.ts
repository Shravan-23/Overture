import type { IncomingMessage, ServerResponse } from "node:http";

let appPromise: Promise<(req: IncomingMessage, res: ServerResponse) => void> | null = null;

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const [{ createApp }, { config }, { initDatabase }] = await Promise.all([
        import("../backend/dist/app.js"),
        import("../backend/dist/config/env.js"),
        import("../backend/dist/db/database.js"),
      ]);
      const db = await initDatabase(config.dbPath, {
        seed: true,
        databaseUrl: process.env.DATABASE_URL,
      });
      return createApp(db, { serveStatic: false }) as unknown as (
        req: IncomingMessage,
        res: ServerResponse,
      ) => void;
    })();
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp();
  return app(req, res);
}
