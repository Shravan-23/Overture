import { config } from "./config/env.js";
import { initDatabase } from "./db/database.js";
import { createApp } from "./app.js";

async function start() {
  const db = await initDatabase(config.dbPath, { seed: true });
  const app = createApp(db);

  app.listen(config.port, () => {
    console.log(`Overture API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start Overture API:", err);
  process.exit(1);
});
