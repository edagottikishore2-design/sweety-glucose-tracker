import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/config/db.js";
import { seed } from "./sample.js";
import { createApp } from "../src/app.js";

export async function startDemo(port = 0) {
  const db = new PGlite();
  await db.exec(schema);
  await seed(db, "DemoOnly!2026");
  const app = createApp(db);
  function listen(number) {
    return new Promise((resolve, reject) => {
      const server = app.listen(number, "127.0.0.1", (error) => {
        if (error) reject(error);
        else resolve(server);
      });
    });
  }
  let server;
  try {
    server = await listen(port);
  } catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
    server = await listen(0);
  }
  server.once("close", () => db.close());
  return server;
}
